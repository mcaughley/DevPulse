import { fetchJson, fetchText, HttpError } from "../http";
import type {
  RepoDetails,
  SearchItem,
  SearchOptions,
  SourceResult,
} from "./types";

const API = "https://api.github.com";

interface GhRepo {
  id: number;
  full_name: string;
  description: string | null;
  html_url: string;
  homepage: string | null;
  language: string | null;
  stargazers_count: number;
  forks_count: number;
  open_issues_count: number;
  topics?: string[];
  license?: { spdx_id?: string | null; name?: string | null } | null;
  owner?: { login?: string; avatar_url?: string } | null;
  created_at?: string;
  updated_at?: string;
  pushed_at?: string;
}

interface GhSearchResponse<T> {
  total_count: number;
  items: T[];
}

function headers(token: string | null, accept?: string): Record<string, string> {
  return {
    Accept: accept ?? "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "DevPulse",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

function wrapRateLimit(err: unknown): never {
  if (err instanceof HttpError && (err.status === 403 || err.status === 429)) {
    throw new HttpError(
      err.status,
      "GitHub rate limit reached — results will recover in about a minute",
    );
  }
  throw err;
}

function mapRepo(repo: GhRepo): SearchItem {
  return {
    id: `gh-${repo.id}`,
    source: "github",
    kind: "repo",
    title: repo.full_name,
    description: repo.description,
    url: repo.html_url,
    language: repo.language,
    stars: repo.stargazers_count,
    owner: repo.owner?.login ?? null,
    avatarUrl: repo.owner?.avatar_url ?? null,
    updatedAt: repo.pushed_at ?? repo.updated_at ?? null,
    tags: (repo.topics ?? []).slice(0, 6),
  };
}

export async function searchGithubRepos(
  q: string,
  opts: SearchOptions,
  token: string | null,
): Promise<SourceResult> {
  const query = opts.language ? `${q} language:"${opts.language}"` : q;
  const params = new URLSearchParams({
    q: query,
    per_page: String(opts.perSource),
  });
  if (opts.sort === "stars") params.set("sort", "stars");
  if (opts.sort === "updated") params.set("sort", "updated");
  try {
    const data = await fetchJson<GhSearchResponse<GhRepo>>(
      `${API}/search/repositories?${params}`,
      { headers: headers(token) },
    );
    return { items: data.items.map(mapRepo), totalCount: data.total_count };
  } catch (err) {
    wrapRateLimit(err);
  }
}

export interface CodeMatch {
  id: string;
  fileName: string;
  path: string;
  repoFullName: string;
  repoUrl: string;
  htmlUrl: string;
  language?: string | null;
  snippet?: string | null;
}

interface GhCodeItem {
  name: string;
  path: string;
  sha: string;
  html_url: string;
  repository: { full_name: string; html_url: string };
  text_matches?: Array<{ fragment?: string }>;
}

export async function searchGithubCode(
  q: string,
  language: string | undefined,
  perPage: number,
  token: string,
): Promise<{ items: CodeMatch[]; totalCount: number }> {
  const query = language ? `${q} language:${language}` : q;
  const params = new URLSearchParams({ q: query, per_page: String(perPage) });
  try {
    const data = await fetchJson<GhSearchResponse<GhCodeItem>>(
      `${API}/search/code?${params}`,
      { headers: headers(token, "application/vnd.github.text-match+json") },
    );
    const items = data.items.map((item, idx) => ({
      id: `ghc-${item.sha ?? idx}-${idx}`,
      fileName: item.name,
      path: item.path,
      repoFullName: item.repository.full_name,
      repoUrl: item.repository.html_url,
      htmlUrl: item.html_url,
      language: language ?? null,
      snippet: item.text_matches?.[0]?.fragment ?? null,
    }));
    return { items, totalCount: data.total_count };
  } catch (err) {
    wrapRateLimit(err);
  }
}

export async function getGithubRepoDetails(
  fullName: string,
  token: string | null,
): Promise<RepoDetails> {
  const repo = await fetchJson<GhRepo>(
    `${API}/repos/${fullName}`,
    { headers: headers(token) },
  ).catch(wrapRateLimit);
  let readme: string | null = null;
  try {
    readme = await fetchText(`${API}/repos/${fullName}/readme`, {
      headers: headers(token, "application/vnd.github.raw+json"),
    });
    if (readme.length > 15_000) readme = `${readme.slice(0, 15_000)}\n\n…`;
  } catch {
    readme = null;
  }
  return {
    source: "github",
    fullName: repo.full_name,
    description: repo.description,
    url: repo.html_url,
    homepage: repo.homepage || null,
    stars: repo.stargazers_count,
    forks: repo.forks_count,
    openIssues: repo.open_issues_count,
    language: repo.language,
    license: repo.license?.spdx_id ?? repo.license?.name ?? null,
    owner: repo.owner?.login ?? fullName.split("/")[0] ?? "unknown",
    avatarUrl: repo.owner?.avatar_url ?? null,
    topics: (repo.topics ?? []).slice(0, 12),
    createdAt: repo.created_at ?? null,
    updatedAt: repo.pushed_at ?? repo.updated_at ?? null,
    readme,
  };
}

/** total_count for a repository search query — used for competition scans and activity stats. */
export async function countGithubRepos(
  q: string,
  token: string | null,
): Promise<number> {
  const params = new URLSearchParams({ q, per_page: "1" });
  try {
    const data = await fetchJson<GhSearchResponse<GhRepo>>(
      `${API}/search/repositories?${params}`,
      { headers: headers(token) },
    );
    return data.total_count;
  } catch (err) {
    wrapRateLimit(err);
  }
}
