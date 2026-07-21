import { logger } from "./logger";
import { generateNiches } from "./ai";
import { getGitHubToken } from "./githubAuth";
import { scheduleGithubSearch } from "./ghQueue";
import { isRateLimit, sleep } from "./http";
import { countGithubRepos } from "./sources/github";
import { readSnapshot, writeSnapshot } from "./snapshotStore";

const KEY = "niches:report";

export interface Niche {
  rank: number;
  name: string;
  category: string;
  thesis: string;
  aiCase: string;
  starterPrompts: string[];
  businessModel: string;
  agentType: string;
  platforms: string[];
  keyword: string;
  competitionRepoCount: number | null;
  competitionLabel: string | null;
  scannedAt: string | null;
}

export interface NicheReport {
  generatedAt: string;
  scannedCount: number;
  totalCount: number;
  niches: Niche[];
}

let generating: Promise<NicheReport> | null = null;
let scanActive = false;
/** Latest generation stamp written by this process; guards stale scan writes. */
let currentStamp: string | null = null;

function labelFor(count: number): string {
  if (count < 150) return "low";
  if (count < 1500) return "moderate";
  return "crowded";
}

async function generate(): Promise<NicheReport> {
  logger.info("generating niche report");
  const generated = await generateNiches();
  const report: NicheReport = {
    generatedAt: new Date().toISOString(),
    scannedCount: 0,
    totalCount: generated.length,
    niches: generated.map((niche, idx) => ({
      ...niche,
      rank: idx + 1,
      competitionRepoCount: null,
      competitionLabel: null,
      scannedAt: null,
    })),
  };
  currentStamp = report.generatedAt;
  await writeSnapshot(KEY, report);
  startScan();
  return report;
}

function startScan(): void {
  if (scanActive) return;
  scanActive = true;
  void scanCompetition()
    .catch((err) => logger.warn({ err }, "competition scan stopped"))
    .finally(() => {
      scanActive = false;
    });
}

/**
 * Sequentially counts existing GitHub repos per niche keyword through the
 * shared GitHub queue (paced slower than trends so user-facing search keeps
 * quota headroom). Progress is persisted after every niche so clients can
 * stream it in. Always scans whatever report is current: if a refresh
 * supersedes the report mid-call, the pending result is discarded and the
 * loop picks up the new report.
 */
async function scanCompetition(): Promise<void> {
  const token = await getGitHubToken();
  const pace = token ? 2_500 : 15_000;
  let rateLimitStrikes = 0;

  for (;;) {
    const snap = await readSnapshot<NicheReport>(KEY);
    if (!snap) return;
    const gen = snap.data.generatedAt;
    const next = snap.data.niches.find((n) => n.scannedAt === null);
    if (!next) return;

    let count: number | null = null;
    try {
      count = await scheduleGithubSearch(
        () => countGithubRepos(`"${next.keyword}" in:name,description`, token),
        pace,
      );
    } catch (err) {
      if (isRateLimit(err) && rateLimitStrikes < 5) {
        rateLimitStrikes += 1;
        logger.warn(
          { keyword: next.keyword, strike: rateLimitStrikes },
          "competition scan rate limited, backing off",
        );
        await sleep(65_000);
        continue;
      }
      logger.warn({ err, keyword: next.keyword }, "competition query failed");
      // fall through with count = null: mark the niche scanned so the loop advances
    }
    rateLimitStrikes = 0;

    // Merge into the freshest snapshot; discard the result if a newer report
    // replaced it while the GitHub call was in flight.
    const fresh = await readSnapshot<NicheReport>(KEY);
    if (!fresh || fresh.data.generatedAt !== gen) continue;
    if (currentStamp !== null && gen !== currentStamp) continue;
    const target = fresh.data.niches.find((n) => n.rank === next.rank);
    if (!target || target.scannedAt !== null) continue;

    if (count !== null) {
      target.competitionRepoCount = count;
      target.competitionLabel = labelFor(count);
    }
    target.scannedAt = new Date().toISOString();
    fresh.data.scannedCount = fresh.data.niches.filter(
      (n) => n.scannedAt !== null,
    ).length;
    await writeSnapshot(KEY, fresh.data);
  }
}

/** Returns the cached report, resuming any unfinished scan; null while the first generation runs. */
export async function getNicheReport(): Promise<NicheReport | null> {
  const snap = await readSnapshot<NicheReport>(KEY);
  if (snap) {
    if (snap.data.scannedCount < snap.data.totalCount) {
      startScan();
    }
    return snap.data;
  }
  if (!generating) {
    generating = generate().finally(() => {
      generating = null;
    });
    generating.catch((err) => logger.error({ err }, "niche generation failed"));
  }
  return null;
}

/** Regenerates the report with AI and restarts the competition scan. */
export async function refreshNicheReport(): Promise<NicheReport> {
  if (!generating) {
    generating = generate().finally(() => {
      generating = null;
    });
  }
  return generating;
}
