import { fetchJson, fetchJsonWithHeaders, fetchText } from "../http";
import type {
  RepoDetails,
  SearchItem,
  SearchOptions,
  SourceResult,
} from "./types";

const API = "https://gitlab.com/api/v4";

interface GlProject {
  id: number;
  path_with_namespace: string;
  name_with_namespace?: string;
  description: string | null;
  web_url: string;
  star_count: number;
  forks_count?: number;
  open_issues_count?: number;
  avatar_url: string | null;
  last_activity_at?: string;
  created_at?: string;
  topics?: string[];
  tag_list?: string[];
  namespace?: { path?: string; full_path?: string; avatar_url?: string | null };
  license?: { name?: string } | null;
  readme_url?: string | null;
}

function mapProject(p: GlProject): SearchItem {
  return {
    id: `gl-${p.id}`,
    source: "gitlab",
    kind: "repo",
    title: p.path_with_namespace,
    description: p.description,
    url: p.web_url,
    stars: p.star_count,
    owner: p.namespace?.full_path ?? p.path_with_namespace.split("/")[0] ?? null,
    avatarUrl: p.avatar_url ?? p.namespace?.avatar_url ?? null,
    updatedAt: p.last_activity_at ?? null,
    tags: (p.topics ?? p.tag_list ?? []).slice(0, 6),
  };
}

export async function searchGitlabProjects(
  q: string,
  opts: SearchOptions,
): Promise<SourceResult> {
  const params = new URLSearchParams({
    search: q,
    per_page: String(opts.perSource),
  });
  if (opts.sort === "stars") {
    params.set("order_by", "star_count");
    params.set("sort", "desc");
  } else if (opts.sort === "updated") {
    params.set("order_by", "last_activity_at");
    params.set("sort", "desc");
  } else {
    params.set("order_by", "similarity");
    params.set("sort", "desc");
  }
  if (opts.language) params.set("with_programming_language", opts.language);

  const { data, headers } = await fetchJsonWithHeaders<GlProject[]>(
    `${API}/projects?${params}`,
  );
  const total = Number.parseInt(headers.get("x-total") ?? "", 10);
  return {
    items: data.map(mapProject),
    totalCount: Number.isFinite(total) ? total : data.length,
  };
}

export async function getGitlabRepoDetails(
  fullName: string,
): Promise<RepoDetails> {
  const project = await fetchJson<GlProject>(
    `${API}/projects/${encodeURIComponent(fullName)}?license=true`,
  );

  let language: string | null = null;
  try {
    const langs = await fetchJson<Record<string, number>>(
      `${API}/projects/${encodeURIComponent(fullName)}/languages`,
    );
    language = Object.entries(langs).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  } catch {
    language = null;
  }

  let readme: string | null = null;
  if (project.readme_url) {
    try {
      readme = await fetchText(
        project.readme_url.replace("/-/blob/", "/-/raw/"),
      );
      if (readme.length > 15_000) readme = `${readme.slice(0, 15_000)}\n\n…`;
    } catch {
      readme = null;
    }
  }

  return {
    source: "gitlab",
    fullName: project.path_with_namespace,
    description: project.description,
    url: project.web_url,
    homepage: null,
    stars: project.star_count,
    forks: project.forks_count ?? 0,
    openIssues: project.open_issues_count ?? null,
    language,
    license: project.license?.name ?? null,
    owner:
      project.namespace?.full_path ??
      project.path_with_namespace.split("/")[0] ??
      "unknown",
    avatarUrl: project.avatar_url ?? null,
    topics: (project.topics ?? []).slice(0, 12),
    createdAt: project.created_at ?? null,
    updatedAt: project.last_activity_at ?? null,
    readme,
  };
}
