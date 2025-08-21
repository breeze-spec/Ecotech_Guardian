import { storage } from '../storage';
import { fetchCHIRPSData, fetchSentinelData } from './satellite';
import WebSocket from 'ws';

export class AutoUpdateService {
  private interval: NodeJS.Timeout | null = null;
  private isRunning = false;
  private lastUpdateTime = 0;
  private updateInProgress = false;
  
  constructor(private wss: WebSocket.Server) {}

  start() {
    if (this.isRunning) return;
    
    this.isRunning = true;
    console.log('Starting auto-update service - updates every 5 minutes');
    
    // Initial update after 10 seconds to let system initialize
    setTimeout(() => this.performUpdate(), 10000);
    
    // Set up interval for every 5 minutes to reduce load
    this.interval = setInterval(() => {
      this.performUpdate();
    }, 300000); // 5 minutes instead of 1 minute
  }

  stop() {
    if (this.interval) {
      clearInterval(this.interval);
      this.interval = null;
    }
    this.isRunning = false;
    console.log('Auto-update service stopped');
  }

  private async performUpdate() {
    // Prevent overlapping updates
    if (this.updateInProgress) {
      console.log('Update already in progress, skipping...');
      return;
    }

    const now = Date.now();
    // Rate limiting: minimum 4 minutes between updates
    if (now - this.lastUpdateTime < 240000) {
      console.log('Update rate limited, skipping...');
      return;
    }

    this.updateInProgress = true;
    this.lastUpdateTime = now;

    try {
      console.log('Performing scheduled data update...');
      
      const counties = await storage.getCounties();
      if (counties.length === 0) {
        console.log('No counties found, skipping update');
        return;
      }

      // Process counties sequentially to avoid overwhelming APIs
      let successCount = 0;
      for (const county of counties) {
        if (county.bounds) {
          try {
            await this.updateCountyData(county);
            successCount++;
            // Brief delay between counties to be respectful to APIs
            await new Promise(resolve => setTimeout(resolve, 2000));
          } catch (error) {
            console.error(`Failed to update ${county.name}:`, error);
          }
        }
      }
      
      // Only broadcast if we have successful updates
      if (successCount > 0) {
        this.broadcastUpdate({
          type: 'data_update',
          timestamp: new Date().toISOString(),
          countiesUpdated: successCount,
          message: `Satellite data updated for ${successCount} counties`
        });
      }

      console.log(`Data update completed for ${successCount}/${counties.length} counties`);
    } catch (error) {
      console.error('Auto-update error:', error);
    } finally {
      this.updateInProgress = false;
    }
  }

  private async updateCountyData(county: any): Promise<void> {
    // Check if county has recent data (within last 4 hours) to avoid redundant updates
    const recentData = await storage.getSatelliteData(county.id, undefined, 1);
    if (recentData.length > 0) {
      const lastUpdate = new Date(recentData[0].createdAt!).getTime();
      const fourHoursAgo = Date.now() - (4 * 60 * 60 * 1000);
      if (lastUpdate > fourHoursAgo) {
        console.log(`Skipping ${county.name} - recent data exists`);
        return;
      }
    }

    const bbox = [
      county.bounds.west,
      county.bounds.south,
      county.bounds.east,
      county.bounds.north
    ];

    const endDate = new Date();
    const startDate = new Date(endDate.getTime() - 7 * 24 * 60 * 60 * 1000); // Last 7 days

    // Fetch CHIRPS data with error handling
    try {
      const chirpsData = await fetchCHIRPSData(bbox, startDate, endDate);
      
      // Store only the most recent data point to avoid duplication
      if (chirpsData.length > 0) {
        const latestPoint = chirpsData[0];
        await storage.createSatelliteData({
          countyId: county.id,
          dataType: 'precipitation',
          date: new Date(latestPoint.date),
          value: latestPoint.precipitation.toString(),
          unit: 'mm',
          metadata: {
            source: 'CHIRPS',
            coordinates: latestPoint.coordinates || bbox,
            quality: 'real-time',
            updateTime: new Date().toISOString()
          }
        });
      }
    } catch (error: any) {
      throw new Error(`CHIRPS update failed: ${error?.message || 'Unknown error'}`);
    }

    // Update Sentinel data less frequently (only for every 3rd county update)
    const shouldUpdateSentinel = Date.now() % 3 === 0;
    if (shouldUpdateSentinel) {
      try {
        const sentinelData = await fetchSentinelData(
          'SENTINEL-2',
          bbox,
          startDate.toISOString().split('T')[0],
          endDate.toISOString().split('T')[0]
        );

        if (sentinelData.length > 0) {
          const latestSentinel = sentinelData[0];
          await storage.createSatelliteData({
            countyId: county.id,
            dataType: 'optical',
            date: new Date(latestSentinel.ContentDate.Start),
            value: "1",
            unit: 'presence',
            metadata: {
              source: 'Sentinel-2',
              cloudCover: latestSentinel.CloudCover || 'unknown',
              footprint: latestSentinel.Footprint || 'unknown',
              updateTime: new Date().toISOString()
            }
          });
        }
      } catch (error: any) {
        console.warn(`Sentinel update failed for ${county.name}:`, error?.message || 'Unknown error');
      }
    }

    // Alert generation with improved logic
    await this.checkAndCreateAlerts(county);
  }

  private async checkAndCreateAlerts(county: any): Promise<void> {
    const recentData = await storage.getSatelliteData(county.id, 'precipitation', 5);
    if (recentData.length < 3) return; // Not enough data

    const avgPrecipitation = recentData
      .slice(0, 3)
      .reduce((sum, d) => sum + parseFloat(d.value), 0) / 3;

    if (avgPrecipitation >= 5) return; // Precipitation is adequate

    // Check for existing recent alerts to avoid spam
    const existingAlerts = await storage.getAlertsByCounty(county.id);
    const recentDroughtAlert = existingAlerts.find(alert => 
      alert.type === 'drought' && 
      new Date(alert.createdAt!).getTime() > Date.now() - 24 * 60 * 60 * 1000
    );

    if (recentDroughtAlert) return; // Recent alert already exists

    const severity = avgPrecipitation < 2 ? 'extreme' : avgPrecipitation < 3.5 ? 'severe' : 'moderate';
    
    await storage.createAlert({
      title: `Drought Alert - ${county.name}`,
      type: 'drought',
      description: `Low precipitation detected: ${avgPrecipitation.toFixed(1)}mm average over last 3 readings`,
      countyId: county.id,
      severity,
      value: avgPrecipitation.toString(),
      unit: 'mm'
    });

    // Broadcast new alert
    this.broadcastUpdate({
      type: 'new_alert',
      countyId: county.id,
      countyName: county.name,
      severity,
      message: `New ${severity} drought alert for ${county.name}`
    });
  }

  private broadcastUpdate(data: any) {
    if (this.wss.clients.size === 0) return; // No clients connected
    
    const message = JSON.stringify(data);
    const connectedClients = Array.from(this.wss.clients).filter(
      client => client.readyState === WebSocket.OPEN
    );
    
    if (connectedClients.length === 0) return; // No connected clients
    
    connectedClients.forEach((client) => {
      try {
        client.send(message);
      } catch (error) {
        console.warn('Failed to send WebSocket message:', error);
      }
    });
  }
}