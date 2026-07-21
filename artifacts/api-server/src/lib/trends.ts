import { logger } from "./logger";
import { getGitHubToken } from "./githubAuth";
import { scheduleGithubSearch } from "./ghQueue";
import { errorMessage } from "./http";
import { aiTrendCommentary } from "./ai";
import { countGithubRepos, searchGithubRepos } from "./sources/github";
import { topHuggingFaceModels } from "./sources/huggingface";
import { isFresh, readSnapshot, writeSnapshot } from "./snapshotStore";

const OVERVIEW_KEY = "trends:overview";
const COMMENTARY_KEY = "trends:commentary";
const TTL_MS = 6 * 60 * 60 * 1000;

export interface TrendsOverview {
  generatedAt: string;
  trendingRepos: Array<{
    fullName: string;
    description?: string | null;
    url: string;
    stars: number;
    language?: string | null;
    avatarUrl?: string | null;
    createdAt?: string | null;
  }>;
  languageShare: Array<{ language: string; count: number; percent: number }>;
  activity: Array<{ month: string; newRepos: number }>;
  topTools: Array<{
    name: string;
    source: "github" | "huggingface";
    url: string;
    description?: string | null;
    metricLabel: string;
    metricValue: number;
    language?: string | null;
  }>;
}

// GitHub's repo search API does not support parentheses — keep OR chains flat.
const AI_QUERY = 'llm OR copilot OR "ai agent"';

function monthWindow(offset: number): { label: string; start: string; end: string } {
  const now = new Date();
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - offset, 1));
  const end = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0));
  const label = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
  return {
    label,
    start: d.toISOString().slice(0, 10),
    end: end.toISOString().slice(0, 10),
  };
}

async function computeOverview(): Promise<TrendsOverview> {
  const token = await getGitHubToken();
  const pace = token ? 2_200 : 8_000;
  const ninetyDaysAgo = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);

  // All calls go through the shared queue so this compute and the niche
  // competition scan together stay inside GitHub search rate limits.
  const trending = await scheduleGithubSearch(
    () =>
      searchGithubRepos(
        `${AI_QUERY} created:>${ninetyDaysAgo}`,
        { sort: "stars", perSource: 12 },
        token,
      ),
    pace,
  );

  const corpus = await scheduleGithubSearch(
    () => searchGithubRepos(AI_QUERY, { sort: "stars", perSource: 25 }, token),
    pace,
  );

  const langCounts = new Map<string, number>();
  for (const repo of corpus.items) {
    if (repo.language) {
      langCounts.set(repo.language, (langCounts.get(repo.language) ?? 0) + 1);
    }
  }
  const langTotal = [...langCounts.values()].reduce((a, b) => a + b, 0) || 1;
  const languageShare = [...langCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([language, count]) => ({
      language,
      count,
      percent: Math.round((count / langTotal) * 1000) / 10,
    }));

  const activity: TrendsOverview["activity"] = [];
  for (let offset = 5; offset >= 0; offset--) {
    const { label, start, end } = monthWindow(offset);
    const newRepos = await scheduleGithubSearch(
      () => countGithubRepos(`${AI_QUERY} created:${start}..${end}`, token),
      pace,
    );
    activity.push({ month: label, newRepos });
  }

  const tools = await scheduleGithubSearch(
    () =>
      searchGithubRepos(
        '"coding agent" OR "code assistant" OR "ai pair programmer" stars:>500',
        { sort: "stars", perSource: 8 },
        token,
      ),
    pace,
  );
  const topTools: TrendsOverview["topTools"] = tools.items.map((repo) => ({
    name: repo.title,
    source: "github",
    url: repo.url,
    description: repo.description ?? null,
    metricLabel: "stars",
    metricValue: repo.stars ?? 0,
    language: repo.language ?? null,
  }));
  try {
    const models = await topHuggingFaceModels("code", 6);
    for (const model of models) {
      topTools.push({
        name: model.id,
        source: "huggingface",
        url: `https://huggingface.co/${model.id}`,
        description: model.pipeline_tag ? `Pipeline: ${model.pipeline_tag}` : null,
        metricLabel: "downloads",
        metricValue: model.downloads ?? 0,
        language: null,
      });
    }
  } catch (err) {
    logger.warn({ err }, "hugging face top models unavailable");
  }

  return {
    generatedAt: new Date().toISOString(),
    trendingRepos: trending.items.map((repo) => ({
      fullName: repo.title,
      description: repo.description ?? null,
      url: repo.url,
      stars: repo.stars ?? 0,
      language: repo.language ?? null,
      avatarUrl: repo.avatarUrl ?? null,
      createdAt: null,
    })),
    languageShare,
    activity,
    topTools,
  };
}

let overviewInFlight: Promise<TrendsOverview> | null = null;

export async function getTrendsOverview(): Promise<TrendsOverview> {
  const snap = await readSnapshot<TrendsOverview>(OVERVIEW_KEY);
  if (snap && isFresh(snap.generatedAt, TTL_MS)) return snap.data;

  if (!overviewInFlight) {
    overviewInFlight = computeOverview().finally(() => {
      overviewInFlight = null;
    });
  }
  try {
    const fresh = await overviewInFlight;
    await writeSnapshot(OVERVIEW_KEY, fresh);
    return fresh;
  } catch (err) {
    if (snap) {
      logger.warn(
        { err: errorMessage(err) },
        "trend recompute failed, serving stale snapshot",
      );
      return snap.data;
    }
    throw err;
  }
}

export interface TrendCommentary {
  commentary: string;
  generatedAt: string;
}

let commentaryInFlight: Promise<TrendCommentary> | null = null;

export async function getTrendsCommentary(): Promise<TrendCommentary> {
  const overview = await getTrendsOverview();
  const snap = await readSnapshot<TrendCommentary>(COMMENTARY_KEY);
  if (
    snap &&
    isFresh(snap.generatedAt, TTL_MS) &&
    snap.data.generatedAt >= overview.generatedAt
  ) {
    return snap.data;
  }

  if (!commentaryInFlight) {
    commentaryInFlight = (async () => {
      const commentary = await aiTrendCommentary(overview);
      return { commentary, generatedAt: new Date().toISOString() };
    })().finally(() => {
      commentaryInFlight = null;
    });
  }
  try {
    const fresh = await commentaryInFlight;
    await writeSnapshot(COMMENTARY_KEY, fresh);
    return fresh;
  } catch (err) {
    if (snap) return snap.data;
    throw err;
  }
}
