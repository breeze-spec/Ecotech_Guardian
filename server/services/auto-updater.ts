import { storage } from '../storage';
import { fetchCHIRPSData, fetchSentinelData } from './satellite';
import { analyzeDroughtConditions } from './openai';
import WebSocket from 'ws';

export class AutoUpdateService {
  private interval: NodeJS.Timeout | null = null;
  private isRunning = false;
  
  constructor(private wss: WebSocket.Server) {}

  start() {
    if (this.isRunning) return;
    
    this.isRunning = true;
    console.log('Starting auto-update service - updates every 60 seconds');
    
    // Initial update
    this.performUpdate();
    
    // Set up interval for every minute
    this.interval = setInterval(() => {
      this.performUpdate();
    }, 60000); // 60 seconds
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
    try {
      console.log('Performing scheduled data update...');
      
      const counties = await storage.getCounties();
      const updatePromises = [];

      // Update satellite data for each county
      for (const county of counties) {
        if (county.bounds) {
          updatePromises.push(this.updateCountyData(county));
        }
      }

      await Promise.allSettled(updatePromises);
      
      // Broadcast update notification via WebSocket
      this.broadcastUpdate({
        type: 'data_update',
        timestamp: new Date().toISOString(),
        message: 'Satellite data updated from CHIRPS and Sentinel sources'
      });

      console.log(`Data update completed for ${counties.length} counties`);
    } catch (error) {
      console.error('Auto-update error:', error);
    }
  }

  private async updateCountyData(county: any) {
    try {
      // Update CHIRPS precipitation data
      const bbox = [
        county.bounds.west,
        county.bounds.south,
        county.bounds.east,
        county.bounds.north
      ];

      const endDate = new Date();
      const startDate = new Date(endDate.getTime() - 7 * 24 * 60 * 60 * 1000); // Last 7 days

      // Fetch and store CHIRPS data
      try {
        const chirpsData = await fetchCHIRPSData(bbox, startDate, endDate);
        
        for (const dataPoint of chirpsData.slice(0, 3)) { // Store recent 3 points
          await storage.createSatelliteData({
            countyId: county.id,
            dataType: 'precipitation',
            date: new Date(dataPoint.date),
            value: dataPoint.precipitation.toString(),
            unit: 'mm',
            metadata: {
              source: 'CHIRPS',
              coordinates: dataPoint.coordinates || bbox,
              quality: 'real-time',
              updateTime: new Date().toISOString()
            }
          });
        }
      } catch (error: any) {
        console.warn(`CHIRPS update failed for ${county.name}:`, error?.message || 'Unknown error');
      }

      // Update Sentinel data periodically (less frequent)
      if (Math.random() < 0.3) { // 30% chance to reduce API calls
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

      // Generate new alerts based on updated data
      const recentData = await storage.getSatelliteData(county.id, undefined, 10);
      if (recentData.length > 5) {
        // Check for drought conditions
        const precipitationData = recentData.filter(d => d.dataType === 'precipitation');
        if (precipitationData.length >= 3) {
          const avgPrecipitation = precipitationData
            .slice(0, 3)
            .reduce((sum, d) => sum + parseFloat(d.value), 0) / 3;

          if (avgPrecipitation < 5) { // Very low precipitation
            // Check if we already have a recent alert
            const existingAlerts = await storage.getAlertsByCounty(county.id);
            const recentDroughtAlert = existingAlerts.find(alert => 
              alert.type === 'drought' && 
              new Date(alert.createdAt!).getTime() > Date.now() - 24 * 60 * 60 * 1000
            );

            if (!recentDroughtAlert) {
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
          }
        }
      }

    } catch (error) {
      console.error(`County data update failed for ${county.name}:`, error);
    }
  }

  private broadcastUpdate(data: any) {
    const message = JSON.stringify(data);
    this.wss.clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(message);
      }
    });
  }
}