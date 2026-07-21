import { Router, type IRouter } from "express";
import { desc } from "drizzle-orm";
import {
  ClearRecentSearchesResponse,
  ListRecentSearchesResponse,
} from "@workspace/api-zod";
import { db, recentSearches } from "@workspace/db";

const router: IRouter = Router();

router.get("/searches/recent", async (_req, res): Promise<void> => {
  const rows = await db
    .select()
    .from(recentSearches)
    .orderBy(desc(recentSearches.createdAt))
    .limit(12);
  res.json(
    ListRecentSearchesResponse.parse(
      rows.map((row) => ({
        id: row.id,
        query: row.query,
        sources: row.sources ?? [],
        resultCount: row.resultCount,
        createdAt: row.createdAt.toISOString(),
      })),
    ),
  );
});

router.delete("/searches/recent", async (_req, res): Promise<void> => {
  const deleted = await db.delete(recentSearches).returning();
  res.json(ClearRecentSearchesResponse.parse({ cleared: deleted.length }));
});

export default router;
