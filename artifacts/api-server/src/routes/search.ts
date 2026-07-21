import { Router, type IRouter } from "express";
import {
  FederatedSearchQueryParams,
  FederatedSearchResponse,
  SearchCodeQueryParams,
  SearchCodeResponse,
} from "@workspace/api-zod";
import { db, recentSearches } from "@workspace/db";
import { getGitHubToken } from "../lib/githubAuth";
import { errorMessage } from "../lib/http";
import { searchGithubCode } from "../lib/sources/github";
import {
  ALL_SOURCES,
  searchSource,
  type Source,
} from "../lib/sources";

const router: IRouter = Router();

function parseSources(raw: string | undefined): Source[] {
  if (!raw) return ALL_SOURCES;
  const wanted = raw
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter((s): s is Source => (ALL_SOURCES as string[]).includes(s));
  return wanted.length > 0 ? [...new Set(wanted)] : ALL_SOURCES;
}

router.get("/search", async (req, res): Promise<void> => {
  if (typeof req.query.q !== "string" || req.query.q.trim() === "") {
    res.status(400).json({ error: "Query parameter q is required" });
    return;
  }
  const parsed = FederatedSearchQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { q, language, sort = "relevance", perSource = 8 } = parsed.data;
  const sources = parseSources(parsed.data.sources);
  const started = Date.now();

  const groups = await Promise.all(
    sources.map(async (source) => {
      try {
        const result = await searchSource(source, q, {
          language,
          sort,
          perSource,
        });
        return {
          source,
          items: result.items.slice(0, perSource),
          totalCount: result.totalCount,
        };
      } catch (err) {
        req.log.warn({ source, err: errorMessage(err) }, "source failed");
        return {
          source,
          items: [],
          totalCount: 0,
          error: errorMessage(err),
        };
      }
    }),
  );

  const resultCount = groups.reduce((acc, g) => acc + g.items.length, 0);
  db.insert(recentSearches)
    .values({ query: q, sources, resultCount })
    .catch((err) => req.log.warn({ err }, "failed to record search"));

  res.json(
    FederatedSearchResponse.parse({
      query: q,
      groups,
      tookMs: Date.now() - started,
    }),
  );
});

router.get("/search/code", async (req, res): Promise<void> => {
  if (typeof req.query.q !== "string" || req.query.q.trim() === "") {
    res.status(400).json({ error: "Query parameter q is required" });
    return;
  }
  const parsed = SearchCodeQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { q, language, perPage = 10 } = parsed.data;

  const token = await getGitHubToken();
  if (!token) {
    res.json(
      SearchCodeResponse.parse({ items: [], totalCount: 0, authRequired: true }),
    );
    return;
  }
  try {
    const result = await searchGithubCode(q, language, perPage, token);
    res.json(SearchCodeResponse.parse({ ...result, authRequired: false }));
  } catch (err) {
    req.log.warn({ err: errorMessage(err) }, "code search failed");
    res.json(
      SearchCodeResponse.parse({
        items: [],
        totalCount: 0,
        authRequired: false,
        error: errorMessage(err),
      }),
    );
  }
});

export default router;
