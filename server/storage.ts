import { type County, type Alert, type SatelliteData, type ChatMessage, type Translation, type Report } from "@shared/schema";
import { type InsertCounty, type InsertAlert, type InsertSatelliteData, type InsertChatMessage, type InsertTranslation, type InsertReport } from "@shared/schema";
import { counties, alerts, satelliteData, chatMessages, translations, reports } from "@shared/schema";
import { db } from "./db";
import { eq, desc, and } from "drizzle-orm";
import { randomUUID } from "crypto";

export interface IStorage {
  // Counties
  getCounties(): Promise<County[]>;
  getCounty(id: string): Promise<County | undefined>;
  createCounty(county: InsertCounty): Promise<County>;
  
  // Alerts
  getAlerts(): Promise<Alert[]>;
  getAlertsByCounty(countyId: string): Promise<Alert[]>;
  getActiveAlerts(): Promise<Alert[]>;
  createAlert(alert: InsertAlert): Promise<Alert>;
  updateAlert(id: string, alert: Partial<Alert>): Promise<Alert | undefined>;
  
  // Satellite Data
  getSatelliteData(countyId: string, dataType?: string, limit?: number): Promise<SatelliteData[]>;
  createSatelliteData(data: InsertSatelliteData): Promise<SatelliteData>;
  
  // Chat Messages
  getChatMessages(sessionId: string, limit?: number): Promise<ChatMessage[]>;
  createChatMessage(message: InsertChatMessage): Promise<ChatMessage>;
  
  // Translations
  getTranslations(language: string, category?: string): Promise<Translation[]>;
  getTranslation(key: string, language: string): Promise<Translation | undefined>;
  createTranslation(translation: InsertTranslation): Promise<Translation>;
  
  // Reports
  getReports(): Promise<Report[]>;
  getReport(id: string): Promise<Report | undefined>;
  getReportsByCounty(countyId: string): Promise<Report[]>;
  createReport(report: InsertReport): Promise<Report>;
}

export class DatabaseStorage implements IStorage {
  async getCounties(): Promise<County[]> {
    return await db.select().from(counties);
  }

  async getCounty(id: string): Promise<County | undefined> {
    const [county] = await db.select().from(counties).where(eq(counties.id, id));
    return county || undefined;
  }

  async createCounty(county: InsertCounty): Promise<County> {
    const [created] = await db.insert(counties).values(county).returning();
    return created;
  }

  async getAlerts(): Promise<Alert[]> {
    return await db.select().from(alerts).orderBy(desc(alerts.createdAt));
  }

  async getAlertsByCounty(countyId: string): Promise<Alert[]> {
    return await db.select().from(alerts).where(eq(alerts.countyId, countyId)).orderBy(desc(alerts.createdAt));
  }

  async getActiveAlerts(): Promise<Alert[]> {
    return await db.select().from(alerts).where(eq(alerts.isActive, true)).orderBy(desc(alerts.createdAt));
  }

  async createAlert(alert: InsertAlert): Promise<Alert> {
    const [created] = await db.insert(alerts).values(alert).returning();
    return created;
  }

  async updateAlert(id: string, alert: Partial<Alert>): Promise<Alert | undefined> {
    const [updated] = await db.update(alerts).set(alert).where(eq(alerts.id, id)).returning();
    return updated || undefined;
  }

  async getSatelliteData(countyId: string, dataType?: string, limit?: number): Promise<SatelliteData[]> {
    let whereConditions = [eq(satelliteData.countyId, countyId)];
    
    if (dataType) {
      whereConditions.push(eq(satelliteData.dataType, dataType));
    }
    
    let baseQuery = db.select().from(satelliteData)
      .where(and(...whereConditions))
      .orderBy(desc(satelliteData.date));
    
    if (limit) {
      return await baseQuery.limit(limit);
    }
    
    return await baseQuery;
  }

  async createSatelliteData(data: InsertSatelliteData): Promise<SatelliteData> {
    const [created] = await db.insert(satelliteData).values(data).returning();
    return created;
  }

  async getChatMessages(sessionId: string, limit?: number): Promise<ChatMessage[]> {
    let baseQuery = db.select().from(chatMessages).where(eq(chatMessages.sessionId, sessionId)).orderBy(desc(chatMessages.createdAt));
    
    if (limit) {
      return await baseQuery.limit(limit);
    }
    
    return await baseQuery;
  }

  async createChatMessage(message: InsertChatMessage): Promise<ChatMessage> {
    const [created] = await db.insert(chatMessages).values(message).returning();
    return created;
  }

  async getTranslations(language: string, category?: string): Promise<Translation[]> {
    let whereConditions = [eq(translations.language, language)];
    
    if (category) {
      whereConditions.push(eq(translations.category, category));
    }
    
    return await db.select().from(translations).where(and(...whereConditions));
  }

  async getTranslation(key: string, language: string): Promise<Translation | undefined> {
    const [translation] = await db.select().from(translations)
      .where(and(eq(translations.key, key), eq(translations.language, language)));
    return translation || undefined;
  }

  async createTranslation(translation: InsertTranslation): Promise<Translation> {
    const [created] = await db.insert(translations).values(translation).returning();
    return created;
  }

  async getReports(): Promise<Report[]> {
    return await db.select().from(reports).orderBy(desc(reports.createdAt));
  }

  async getReport(id: string): Promise<Report | undefined> {
    const [report] = await db.select().from(reports).where(eq(reports.id, id));
    return report || undefined;
  }

  async getReportsByCounty(countyId: string): Promise<Report[]> {
    return await db.select().from(reports).where(eq(reports.countyId, countyId)).orderBy(desc(reports.createdAt));
  }

  async createReport(report: InsertReport): Promise<Report> {
    const [created] = await db.insert(reports).values(report).returning();
    return created;
  }
}

export class MemStorage implements IStorage {
  private counties: Map<string, County> = new Map();
  private alerts: Map<string, Alert> = new Map();
  private satelliteData: SatelliteData[] = [];
  private chatMessages: ChatMessage[] = [];
  private translations: Map<string, Translation> = new Map();
  private reports: Map<string, Report> = new Map();

  constructor() {
    this.initializeKenyaCounties();
    this.initializeTranslations();
  }

  private initializeKenyaCounties() {
    const kenyaCounties: County[] = [
      {
        id: "turkana",
        name: "Turkana",
        nameSwahili: "Turkana",
        nameKikuyu: "Turkana",
        nameLuo: "Turkana",
        population: 926976,
        coordinates: { lat: 3.1167, lng: 35.6167 },
        bounds: { north: 5.5, south: 1.0, east: 36.8, west: 34.0 }
      },
      {
        id: "marsabit",
        name: "Marsabit",
        nameSwahili: "Marsabit",
        nameKikuyu: "Marsabit", 
        nameLuo: "Marsabit",
        population: 459785,
        coordinates: { lat: 2.3379, lng: 37.9903 },
        bounds: { north: 4.5, south: 0.8, east: 39.2, west: 36.5 }
      },
      {
        id: "nairobi",
        name: "Nairobi",
        nameSwahili: "Nairobi",
        nameKikuyu: "Nairobi",
        nameLuo: "Nairobi",
        population: 4397073,
        coordinates: { lat: -1.2921, lng: 36.8219 },
        bounds: { north: -1.15, south: -1.44, east: 37.1, west: 36.6 }
      },
      {
        id: "mombasa",
        name: "Mombasa",
        nameSwahili: "Mombasa",
        nameKikuyu: "Mombasa",
        nameLuo: "Mombasa", 
        population: 1208333,
        coordinates: { lat: -4.0435, lng: 39.6682 },
        bounds: { north: -3.9, south: -4.3, east: 39.8, west: 39.5 }
      }
    ];

    kenyaCounties.forEach(county => {
      this.counties.set(county.id, county);
    });
  }

  private initializeTranslations() {
    const translations: Translation[] = [
      // English (default)
      { id: randomUUID(), key: "drought_extreme", language: "en", value: "Extreme Drought", category: "alerts", createdAt: new Date() },
      { id: randomUUID(), key: "drought_moderate", language: "en", value: "Moderate Drought", category: "alerts", createdAt: new Date() },
      { id: randomUUID(), key: "biomass_loss", language: "en", value: "Biomass Loss Detected", category: "alerts", createdAt: new Date() },
      
      // Swahili
      { id: randomUUID(), key: "drought_extreme", language: "sw", value: "Ukame Mkubwa", category: "alerts", createdAt: new Date() },
      { id: randomUUID(), key: "drought_moderate", language: "sw", value: "Ukame Wastani", category: "alerts", createdAt: new Date() },
      { id: randomUUID(), key: "biomass_loss", language: "sw", value: "Upungufu wa Mazao Umegundulika", category: "alerts", createdAt: new Date() },
      
      // Kikuyu
      { id: randomUUID(), key: "drought_extreme", language: "ki", value: "Mwaka Mũnene", category: "alerts", createdAt: new Date() },
      { id: randomUUID(), key: "drought_moderate", language: "ki", value: "Mwaka wa Gatagatĩ", category: "alerts", createdAt: new Date() },
      { id: randomUUID(), key: "biomass_loss", language: "ki", value: "Kũmenyeka Kwega kwa Mĩmera", category: "alerts", createdAt: new Date() },
      
      // Luo
      { id: randomUUID(), key: "drought_extreme", language: "luo", value: "Kel Maduong'", category: "alerts", createdAt: new Date() },
      { id: randomUUID(), key: "drought_moderate", language: "luo", value: "Kel Matin", category: "alerts", createdAt: new Date() },
      { id: randomUUID(), key: "biomass_loss", language: "luo", value: "Yudo mar Cham Oseyudi", category: "alerts", createdAt: new Date() }
    ];

    translations.forEach(translation => {
      const key = `${translation.key}_${translation.language}`;
      this.translations.set(key, translation);
    });
  }

  async getCounties(): Promise<County[]> {
    return Array.from(this.counties.values());
  }

  async getCounty(id: string): Promise<County | undefined> {
    return this.counties.get(id);
  }

  async createCounty(county: InsertCounty): Promise<County> {
    const id = randomUUID();
    const newCounty: County = { 
      ...county, 
      id,
      nameSwahili: county.nameSwahili ?? null,
      nameKikuyu: county.nameKikuyu ?? null,
      nameLuo: county.nameLuo ?? null,
      population: county.population ?? null,
      bounds: county.bounds ?? null
    };
    this.counties.set(id, newCounty);
    return newCounty;
  }

  async getAlerts(): Promise<Alert[]> {
    return Array.from(this.alerts.values());
  }

  async getAlertsByCounty(countyId: string): Promise<Alert[]> {
    return Array.from(this.alerts.values()).filter(alert => alert.countyId === countyId);
  }

  async getActiveAlerts(): Promise<Alert[]> {
    return Array.from(this.alerts.values()).filter(alert => alert.isActive);
  }

  async createAlert(alert: InsertAlert): Promise<Alert> {
    const id = randomUUID();
    const newAlert: Alert = { 
      ...alert, 
      id, 
      createdAt: new Date(),
      isActive: alert.isActive ?? true,
      value: alert.value ?? null,
      titleSwahili: alert.titleSwahili ?? null,
      titleKikuyu: alert.titleKikuyu ?? null,
      titleLuo: alert.titleLuo ?? null,
      descriptionSwahili: alert.descriptionSwahili ?? null,
      descriptionKikuyu: alert.descriptionKikuyu ?? null,
      descriptionLuo: alert.descriptionLuo ?? null,
      unit: alert.unit ?? null
    };
    this.alerts.set(id, newAlert);
    return newAlert;
  }

  async updateAlert(id: string, alert: Partial<Alert>): Promise<Alert | undefined> {
    const existing = this.alerts.get(id);
    if (!existing) return undefined;
    
    const updated = { ...existing, ...alert };
    this.alerts.set(id, updated);
    return updated;
  }

  async getSatelliteData(countyId: string, dataType?: string, limit = 50): Promise<SatelliteData[]> {
    let filtered = this.satelliteData.filter(data => data.countyId === countyId);
    if (dataType) {
      filtered = filtered.filter(data => data.dataType === dataType);
    }
    return filtered
      .sort((a, b) => b.date.getTime() - a.date.getTime())
      .slice(0, limit);
  }

  async createSatelliteData(data: InsertSatelliteData): Promise<SatelliteData> {
    const id = randomUUID();
    const newData: SatelliteData = { 
      ...data, 
      id, 
      createdAt: new Date(),
      metadata: data.metadata ?? null
    };
    this.satelliteData.push(newData);
    return newData;
  }

  async getChatMessages(sessionId: string, limit = 50): Promise<ChatMessage[]> {
    return this.chatMessages
      .filter(msg => msg.sessionId === sessionId)
      .sort((a, b) => a.createdAt!.getTime() - b.createdAt!.getTime())
      .slice(-limit);
  }

  async createChatMessage(message: InsertChatMessage): Promise<ChatMessage> {
    const id = randomUUID();
    const newMessage: ChatMessage = { 
      ...message, 
      id, 
      createdAt: new Date(),
      metadata: message.metadata ?? null,
      language: message.language ?? null
    };
    this.chatMessages.push(newMessage);
    return newMessage;
  }

  async getTranslations(language: string, category?: string): Promise<Translation[]> {
    let filtered = Array.from(this.translations.values()).filter(t => t.language === language);
    if (category) {
      filtered = filtered.filter(t => t.category === category);
    }
    return filtered;
  }

  async getTranslation(key: string, language: string): Promise<Translation | undefined> {
    return this.translations.get(`${key}_${language}`);
  }

  async createTranslation(translation: InsertTranslation): Promise<Translation> {
    const id = randomUUID();
    const newTranslation: Translation = { 
      ...translation, 
      id, 
      createdAt: new Date(),
      category: translation.category ?? null
    };
    const key = `${translation.key}_${translation.language}`;
    this.translations.set(key, newTranslation);
    return newTranslation;
  }

  async getReports(): Promise<Report[]> {
    return Array.from(this.reports.values())
      .sort((a, b) => new Date(b.createdAt!).getTime() - new Date(a.createdAt!).getTime());
  }

  async getReport(id: string): Promise<Report | undefined> {
    return this.reports.get(id);
  }

  async getReportsByCounty(countyId: string): Promise<Report[]> {
    return Array.from(this.reports.values())
      .filter(report => report.countyId === countyId)
      .sort((a, b) => new Date(b.createdAt!).getTime() - new Date(a.createdAt!).getTime());
  }

  async createReport(report: InsertReport): Promise<Report> {
    const id = randomUUID();
    const newReport: Report = { 
      ...report, 
      id, 
      createdAt: new Date(),
      metadata: report.metadata ?? null
    };
    this.reports.set(id, newReport);
    return newReport;
  }
}

export const storage = new DatabaseStorage();
