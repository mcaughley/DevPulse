import { jsonb, pgTable, timestamp, varchar } from "drizzle-orm/pg-core";

/**
 * Generic cache for expensive computed payloads (trend overviews, AI
 * commentary, niche reports). Keyed by a well-known string; the payload is
 * stored as jsonb along with when it was generated.
 */
export const snapshots = pgTable("snapshots", {
  key: varchar("key").primaryKey(),
  data: jsonb("data").notNull(),
  generatedAt: timestamp("generated_at").notNull().defaultNow(),
});

export type SnapshotRow = typeof snapshots.$inferSelect;
export type InsertSnapshot = typeof snapshots.$inferInsert;
