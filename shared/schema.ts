import { sql } from "drizzle-orm";
import { pgTable, text, varchar, decimal, timestamp, jsonb, integer, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const counties = pgTable("counties", {
  id: varchar("id").primaryKey(),
  name: text("name").notNull(),
  nameSwahili: text("name_swahili"),
  nameKikuyu: text("name_kikuyu"),  
  nameLuo: text("name_luo"),
  population: integer("population"),
  coordinates: jsonb("coordinates").$type<{ lat: number; lng: number }>().notNull(),
  bounds: jsonb("bounds").$type<{ north: number; south: number; east: number; west: number }>()
});

export const alerts = pgTable("alerts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  countyId: varchar("county_id").notNull().references(() => counties.id),
  type: text("type").notNull(), // drought, flood, biomass_loss, etc
  severity: text("severity").notNull(), // extreme, high, moderate, low
  title: text("title").notNull(),
  titleSwahili: text("title_swahili"),
  titleKikuyu: text("title_kikuyu"),
  titleLuo: text("title_luo"),
  description: text("description").notNull(),
  descriptionSwahili: text("description_swahili"),
  descriptionKikuyu: text("description_kikuyu"),
  descriptionLuo: text("description_luo"),
  value: decimal("value", { precision: 10, scale: 4 }),
  unit: text("unit"),
  createdAt: timestamp("created_at").defaultNow(),
  isActive: boolean("is_active").default(true)
});

export const satelliteData = pgTable("satellite_data", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  countyId: varchar("county_id").notNull().references(() => counties.id),
  dataType: text("data_type").notNull(), // chirps, sentinel1, sentinel2, biomass
  date: timestamp("date").notNull(),
  value: decimal("value", { precision: 12, scale: 6 }).notNull(),
  unit: text("unit").notNull(),
  metadata: jsonb("metadata").$type<Record<string, any>>(),
  createdAt: timestamp("created_at").defaultNow()
});

export const chatMessages = pgTable("chat_messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  sessionId: varchar("session_id").notNull(),
  role: text("role").notNull(), // user, assistant
  content: text("content").notNull(),
  language: text("language").default("en"),
  metadata: jsonb("metadata").$type<Record<string, any>>(),
  createdAt: timestamp("created_at").defaultNow()
});

export const translations = pgTable("translations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  key: text("key").notNull(),
  language: text("language").notNull(),
  value: text("value").notNull(),
  category: text("category"), // ui, alerts, reports, etc
  createdAt: timestamp("created_at").defaultNow()
});

export const reports = pgTable("reports", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  type: text("type").notNull(),
  countyId: text("county_id").notNull(),
  countyName: text("county_name").notNull(),
  summary: text("summary").notNull(),
  severity: text("severity").notNull(),
  dataPoints: integer("data_points").notNull(),
  findings: text("findings").array().notNull(),
  recommendations: text("recommendations").array().notNull(),
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at").defaultNow()
});

export const insertCountySchema = createInsertSchema(counties);
export const insertAlertSchema = createInsertSchema(alerts).omit({ id: true, createdAt: true });
export const insertSatelliteDataSchema = createInsertSchema(satelliteData).omit({ id: true, createdAt: true });
export const insertChatMessageSchema = createInsertSchema(chatMessages).omit({ id: true, createdAt: true });
export const insertTranslationSchema = createInsertSchema(translations).omit({ id: true, createdAt: true });
export const insertReportSchema = createInsertSchema(reports).omit({ id: true, createdAt: true });

export type County = typeof counties.$inferSelect;
export type Alert = typeof alerts.$inferSelect;
export type SatelliteData = typeof satelliteData.$inferSelect;
export type ChatMessage = typeof chatMessages.$inferSelect;
export type Translation = typeof translations.$inferSelect;
export type Report = typeof reports.$inferSelect;

export type InsertCounty = z.infer<typeof insertCountySchema>;
export type InsertAlert = z.infer<typeof insertAlertSchema>;
export type InsertSatelliteData = z.infer<typeof insertSatelliteDataSchema>;
export type InsertChatMessage = z.infer<typeof insertChatMessageSchema>;
export type InsertTranslation = z.infer<typeof insertTranslationSchema>;
export type InsertReport = z.infer<typeof insertReportSchema>;
