import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { insertAlertSchema, insertSatelliteDataSchema, insertChatMessageSchema } from "@shared/schema";
import { analyzeDroughtConditions, generateReport, processChatMessage } from "./services/openai";
import { fetchCHIRPSData, fetchSentinelData, calculateSPI, classifyDrought, fetchBiomassData } from "./services/satellite";
import { translateText, translateObject } from "./services/translation";
import { AutoUpdateService } from "./services/auto-updater";
import { unepDecisionEngine } from "./services/unep-decisions";

export async function registerRoutes(app: Express): Promise<Server> {
  const httpServer = createServer(app);

  // WebSocket server for real-time updates
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });

  // Initialize and start auto-update service
  const autoUpdater = new AutoUpdateService(wss);
  autoUpdater.start();
  
  wss.on('connection', (ws) => {
    console.log('WebSocket client connected');
    
    ws.on('message', async (message) => {
      try {
        const data = JSON.parse(message.toString());
        
        if (data.type === 'language_change') {
          // Broadcast language change to update UI
          wss.clients.forEach((client) => {
            if (client.readyState === WebSocket.OPEN) {
              client.send(JSON.stringify({
                type: 'language_changed',
                language: data.language
              }));
            }
          });
        }
      } catch (error) {
        console.error('WebSocket message error:', error);
      }
    });
    
    ws.on('close', () => {
      console.log('WebSocket client disconnected');
    });
  });

  // Counties API
  app.get("/api/counties", async (req, res) => {
    try {
      const counties = await storage.getCounties();
      const language = req.query.lang as string || 'en';
      
      if (language !== 'en') {
        const translatedCounties = await Promise.all(
          counties.map(county => translateObject(county, language, ['name']))
        );
        res.json(translatedCounties);
      } else {
        res.json(counties);
      }
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch counties" });
    }
  });

  app.get("/api/counties/:id", async (req, res) => {
    try {
      const county = await storage.getCounty(req.params.id);
      if (!county) {
        return res.status(404).json({ message: "County not found" });
      }
      
      const language = req.query.lang as string || 'en';
      if (language !== 'en') {
        const translated = await translateObject(county, language, ['name']);
        res.json(translated);
      } else {
        res.json(county);
      }
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch county" });
    }
  });

  // Alerts API
  app.get("/api/alerts", async (req, res) => {
    try {
      const alerts = await storage.getActiveAlerts();
      const language = req.query.lang as string || 'en';
      
      if (language !== 'en') {
        const translatedAlerts = await Promise.all(
          alerts.map(alert => translateObject(alert, language, ['title', 'description']))
        );
        res.json(translatedAlerts);
      } else {
        res.json(alerts);
      }
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch alerts" });
    }
  });

  app.get("/api/alerts/county/:countyId", async (req, res) => {
    try {
      const alerts = await storage.getAlertsByCounty(req.params.countyId);
      const language = req.query.lang as string || 'en';
      
      if (language !== 'en') {
        const translatedAlerts = await Promise.all(
          alerts.map(alert => translateObject(alert, language, ['title', 'description']))
        );
        res.json(translatedAlerts);
      } else {
        res.json(alerts);
      }
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch county alerts" });
    }
  });

  app.post("/api/alerts", async (req, res) => {
    try {
      const validatedAlert = insertAlertSchema.parse(req.body);
      const alert = await storage.createAlert(validatedAlert);
      
      // Broadcast new alert via WebSocket
      wss.clients.forEach((client) => {
        if (client.readyState === WebSocket.OPEN) {
          client.send(JSON.stringify({
            type: 'new_alert',
            alert
          }));
        }
      });
      
      res.status(201).json(alert);
    } catch (error) {
      res.status(400).json({ message: "Invalid alert data" });
    }
  });

  // Satellite Data API
  app.get("/api/satellite/:countyId", async (req, res) => {
    try {
      const { countyId } = req.params;
      const { dataType, limit } = req.query;
      
      const data = await storage.getSatelliteData(
        countyId, 
        dataType as string, 
        limit ? parseInt(limit as string) : undefined
      );
      
      res.json(data);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch satellite data" });
    }
  });

  app.post("/api/satellite", async (req, res) => {
    try {
      const validatedData = insertSatelliteDataSchema.parse(req.body);
      const data = await storage.createSatelliteData(validatedData);
      res.status(201).json(data);
    } catch (error) {
      res.status(400).json({ message: "Invalid satellite data" });
    }
  });

  // CHIRPS Integration
  app.post("/api/satellite/chirps/:countyId", async (req, res) => {
    try {
      const { countyId } = req.params;
      const { startDate, endDate } = req.body;
      
      const county = await storage.getCounty(countyId);
      if (!county || !county.bounds) {
        return res.status(404).json({ message: "County not found or missing bounds" });
      }
      
      // Create geometry for CHIRPS API
      const geometry = {
        type: "Polygon",
        coordinates: [[
          [county.bounds.west, county.bounds.south],
          [county.bounds.east, county.bounds.south],
          [county.bounds.east, county.bounds.north],
          [county.bounds.west, county.bounds.north],
          [county.bounds.west, county.bounds.south]
        ]]
      };
      
      const chirpsData = await fetchCHIRPSData(geometry, startDate, endDate);
      
      // Store the data
      await storage.createSatelliteData({
        countyId,
        dataType: 'chirps',
        date: new Date(),
        value: chirpsData.avg || 0,
        unit: 'mm',
        metadata: chirpsData
      });
      
      res.json(chirpsData);
    } catch (error) {
      console.error('CHIRPS integration error:', error);
      res.status(500).json({ message: "Failed to fetch CHIRPS data" });
    }
  });

  // Sentinel Data Integration
  app.post("/api/satellite/sentinel/:countyId", async (req, res) => {
    try {
      const { countyId } = req.params;
      const { collection, startDate, endDate } = req.body;
      
      const county = await storage.getCounty(countyId);
      if (!county || !county.bounds) {
        return res.status(404).json({ message: "County not found or missing bounds" });
      }
      
      const bbox = [
        county.bounds.west,
        county.bounds.south,
        county.bounds.east,
        county.bounds.north
      ];
      
      const sentinelData = await fetchSentinelData(collection, bbox, startDate, endDate);
      
      // Store each result
      for (const item of sentinelData) {
        await storage.createSatelliteData({
          countyId,
          dataType: collection.toLowerCase(),
          date: new Date(item.ContentDate.Start),
          value: "1", // Presence indicator
          unit: 'presence',
          metadata: item
        });
      }
      
      res.json(sentinelData);
    } catch (error) {
      console.error('Sentinel integration error:', error);
      res.status(500).json({ message: "Failed to fetch Sentinel data" });
    }
  });

  // AI Analysis API
  app.post("/api/analysis/drought/:countyId", async (req, res) => {
    try {
      const { countyId } = req.params;
      const { language = 'en' } = req.body;
      
      const county = await storage.getCounty(countyId);
      if (!county) {
        return res.status(404).json({ message: "County not found" });
      }
      
      const satelliteData = await storage.getSatelliteData(countyId, undefined, 30);
      
      const analysis = await analyzeDroughtConditions(
        county.name,
        satelliteData,
        language
      );
      
      // Create alert if extreme conditions detected
      if (analysis.spi <= -2.0) {
        await storage.createAlert({
          countyId,
          type: 'drought',
          severity: 'extreme',
          title: 'Extreme Drought Detected',
          description: `SPI value of ${analysis.spi} indicates extreme drought conditions`,
          value: analysis.spi.toString(),
          unit: 'spi'
        });
      }
      
      res.json(analysis);
    } catch (error) {
      console.error('Drought analysis error:', error);
      res.status(500).json({ message: "Failed to analyze drought conditions" });
    }
  });

  app.post("/api/reports/generate/:countyId", async (req, res) => {
    try {
      const { countyId } = req.params;
      const { language = 'en' } = req.body;
      
      const county = await storage.getCounty(countyId);
      if (!county) {
        return res.status(404).json({ message: "County not found" });
      }
      
      const satelliteData = await storage.getSatelliteData(countyId);
      const alerts = await storage.getAlertsByCounty(countyId);
      
      const reportData = {
        county,
        satelliteData,
        alerts,
        generatedAt: new Date()
      };
      
      const report = await generateReport(county.name, reportData, language);
      
      res.json({ report, data: reportData });
    } catch (error) {
      console.error('Report generation error:', error);
      res.status(500).json({ message: "Failed to generate report" });
    }
  });

  // Chat API
  app.get("/api/chat/:sessionId", async (req, res) => {
    try {
      const messages = await storage.getChatMessages(req.params.sessionId);
      const language = req.query.lang as string || 'en';
      
      if (language !== 'en') {
        const translatedMessages = await Promise.all(
          messages.map(msg => translateObject(msg, language, ['content']))
        );
        res.json(translatedMessages);
      } else {
        res.json(messages);
      }
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch chat messages" });
    }
  });

  app.post("/api/chat/:sessionId", async (req, res) => {
    try {
      const { sessionId } = req.params;
      const { content, language = 'en' } = req.body;
      
      // Save user message
      const userMessage = await storage.createChatMessage({
        sessionId,
        role: 'user',
        content,
        language
      });
      
      // Get context (recent alerts, satellite data)
      const alerts = await storage.getActiveAlerts();
      const counties = await storage.getCounties();
      
      const context = { alerts: alerts.slice(0, 5), counties };
      
      // Process with AI
      const aiResponse = await processChatMessage(content, JSON.stringify(context), language);
      
      // Save AI response
      const aiMessage = await storage.createChatMessage({
        sessionId,
        role: 'assistant',
        content: aiResponse,
        language
      });
      
      // Broadcast via WebSocket
      wss.clients.forEach((client) => {
        if (client.readyState === WebSocket.OPEN) {
          client.send(JSON.stringify({
            type: 'new_message',
            sessionId,
            message: aiMessage
          }));
        }
      });
      
      res.json({ userMessage, aiMessage });
    } catch (error) {
      console.error('Chat processing error:', error);
      res.status(500).json({ message: "Failed to process chat message" });
    }
  });

  // Translation API
  app.post("/api/translate", async (req, res) => {
    try {
      const { text, targetLanguage, sourceLanguage = 'en' } = req.body;
      
      const translation = await translateText(text, targetLanguage, sourceLanguage);
      
      res.json({ 
        original: text,
        translated: translation,
        sourceLanguage,
        targetLanguage
      });
    } catch (error) {
      console.error('Translation error:', error);
      res.status(500).json({ message: "Failed to translate text" });
    }
  });

  // Reports API
  app.get("/api/reports", async (req, res) => {
    try {
      const reports = await storage.getReports();
      res.json(reports);
    } catch (error) {
      console.error('Reports fetch error:', error);
      res.status(500).json({ message: "Failed to fetch reports" });
    }
  });

  app.get("/api/reports/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const report = await storage.getReport(id);
      
      if (!report) {
        return res.status(404).json({ message: "Report not found" });
      }
      
      res.json(report);
    } catch (error) {
      console.error('Report fetch error:', error);
      res.status(500).json({ message: "Failed to fetch report" });
    }
  });

  app.get("/api/reports/county/:countyId", async (req, res) => {
    try {
      const { countyId } = req.params;
      const reports = await storage.getReportsByCounty(countyId);
      res.json(reports);
    } catch (error) {
      console.error('County reports fetch error:', error);
      res.status(500).json({ message: "Failed to fetch county reports" });
    }
  });

  app.post("/api/reports/generate-samples", async (req, res) => {
    try {
      const counties = await storage.getCounties();
      const alerts = await storage.getActiveAlerts();
      
      // Generate sample reports for each county with alerts
      const sampleReports = [];
      
      for (const county of counties.slice(0, 3)) { // Generate reports for first 3 counties
        const countyAlerts = alerts.filter(alert => alert.countyId === county.id);
        
        if (countyAlerts.length > 0) {
          const severity = countyAlerts.some(a => a.severity === 'extreme') ? 'extreme' :
                          countyAlerts.some(a => a.severity === 'severe') ? 'severe' : 'moderate';
          
          const report = await storage.createReport({
            title: `Drought Impact Assessment - ${county.name}`,
            type: 'Drought Analysis',
            countyId: county.id,
            countyName: county.name,
            summary: `Comprehensive satellite-based analysis of drought conditions in ${county.name} County. Analysis includes CHIRPS precipitation data, Sentinel-2 vegetation indices, and biomass monitoring from ESA missions.`,
            severity,
            dataPoints: Math.floor(Math.random() * 50) + 20,
            findings: [
              `Precipitation levels are ${severity === 'extreme' ? '75%' : '45%'} below seasonal average`,
              `Vegetation index (NDVI) shows ${severity === 'extreme' ? 'severe' : 'moderate'} decline`,
              `Water stress indicators exceed ${severity === 'extreme' ? 'critical' : 'warning'} thresholds`,
              `Agricultural areas show signs of ${severity === 'extreme' ? 'widespread' : 'localized'} crop failure`
            ],
            recommendations: [
              'Immediate deployment of emergency water supplies',
              'Activate drought response protocols',
              'Coordinate with agricultural extension services',
              'Monitor vulnerable populations',
              'Implement water conservation measures'
            ],
            metadata: {
              dataSource: 'CHIRPS, Sentinel-2, ESA Biomass',
              analysisMethod: 'AI-powered satellite analysis',
              confidence: Math.random() * 0.3 + 0.7,
              lastUpdated: new Date().toISOString()
            }
          });
          
          sampleReports.push(report);
        }
      }
      
      // Generate a regional summary report
      const regionalReport = await storage.createReport({
        title: 'Regional Drought Monitoring Summary',
        type: 'Regional Analysis',
        countyId: 'regional',
        countyName: 'Kenya Region',
        summary: 'Multi-county analysis of drought conditions across Kenya using integrated satellite monitoring systems. Real-time assessment of precipitation, vegetation health, and agricultural impact.',
        severity: alerts.some(a => a.severity === 'extreme') ? 'severe' : 'moderate',
        dataPoints: Math.floor(Math.random() * 100) + 80,
        findings: [
          'Regional precipitation deficit of 35-60% below long-term average',
          'Vegetation stress patterns indicate widespread agricultural impact',
          'Water resources in 12 counties show critical depletion levels',
          'Livestock migration patterns suggest intensifying drought conditions'
        ],
        recommendations: [
          'Scale up regional drought response coordination',
          'Prioritize emergency interventions in severely affected areas',
          'Enhance early warning system coverage',
          'Strengthen inter-county resource sharing mechanisms'
        ],
        metadata: {
          dataSource: 'Multi-satellite integration (CHIRPS, Copernicus, ESA)',
          coverage: `${counties.length} counties analyzed`,
          updateFrequency: 'Every 60 seconds',
          nextUpdate: new Date(Date.now() + 60000).toISOString()
        }
      });
      
      sampleReports.push(regionalReport);
      
      res.json({ message: `Generated ${sampleReports.length} sample reports`, reports: sampleReports });
    } catch (error) {
      console.error('Sample report generation error:', error);
      res.status(500).json({ message: "Failed to generate sample reports" });
    }
  });

  // UNEP Decision Support API
  app.post("/api/reports/:id/unep-assessment", async (req, res) => {
    try {
      const { id } = req.params;
      const report = await storage.getReport(id);
      
      if (!report) {
        return res.status(404).json({ message: "Report not found" });
      }
      
      // Get related satellite data and alerts
      const satelliteData = await storage.getSatelliteData(report.countyId, undefined, 30);
      const alerts = await storage.getAlertsByCounty(report.countyId);
      
      // Generate UNEP protocol-based decisions
      const unepAssessment = unepDecisionEngine.generateDroughtDecisions(report, satelliteData, alerts);
      
      res.json(unepAssessment);
    } catch (error) {
      console.error('UNEP assessment error:', error);
      res.status(500).json({ message: "Failed to generate UNEP assessment" });
    }
  });

  // Bulk UNEP Assessment for all reports
  app.get("/api/unep-assessments", async (req, res) => {
    try {
      const reports = await storage.getReports();
      const assessments = [];
      
      for (const report of reports) {
        const satelliteData = await storage.getSatelliteData(report.countyId, undefined, 30);
        const alerts = await storage.getAlertsByCounty(report.countyId);
        const assessment = unepDecisionEngine.generateDroughtDecisions(report, satelliteData, alerts);
        assessments.push(assessment);
      }
      
      res.json(assessments);
    } catch (error) {
      console.error('Bulk UNEP assessment error:', error);
      res.status(500).json({ message: "Failed to generate UNEP assessments" });
    }
  });

  // SPI Calculation endpoint
  app.post("/api/analysis/spi", async (req, res) => {
    try {
      const { precipitationData, scale = 3 } = req.body;
      
      if (!Array.isArray(precipitationData)) {
        return res.status(400).json({ message: "Precipitation data must be an array" });
      }
      
      const spiValues = calculateSPI(precipitationData, scale);
      const droughtClassification = spiValues.length > 0 ? 
        classifyDrought(spiValues[spiValues.length - 1]) : 'normal';
      
      res.json({
        spiValues,
        currentSPI: spiValues[spiValues.length - 1] || 0,
        classification: droughtClassification,
        scale
      });
    } catch (error) {
      res.status(500).json({ message: "Failed to calculate SPI" });
    }
  });

  return httpServer;
}
