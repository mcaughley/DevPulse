import {
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

export const recentSearches = pgTable(
  "recent_searches",
  {
    id: serial("id").primaryKey(),
    query: text("query").notNull(),
    sources: jsonb("sources").$type<string[]>().notNull().default([]),
    resultCount: integer("result_count").notNull().default(0),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [index("recent_searches_created_at_idx").on(table.createdAt)],
);

export type RecentSearchRow = typeof recentSearches.$inferSelect;
export type InsertRecentSearch = typeof recentSearches.$inferInsert;
