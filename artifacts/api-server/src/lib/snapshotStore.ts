import { eq } from "drizzle-orm";
import { db, snapshots } from "@workspace/db";

export async function readSnapshot<T>(
  key: string,
): Promise<{ data: T; generatedAt: Date } | null> {
  const [row] = await db.select().from(snapshots).where(eq(snapshots.key, key));
  if (!row) return null;
  return { data: row.data as T, generatedAt: row.generatedAt };
}

export async function writeSnapshot(key: string, data: unknown): Promise<void> {
  const generatedAt = new Date();
  await db
    .insert(snapshots)
    .values({ key, data, generatedAt })
    .onConflictDoUpdate({
      target: snapshots.key,
      set: { data, generatedAt },
    });
}

export function isFresh(generatedAt: Date, ttlMs: number): boolean {
  return Date.now() - generatedAt.getTime() < ttlMs;
}
