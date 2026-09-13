import { fetchJson } from "../http";
import type { SearchItem, SearchOptions, SourceResult } from "./types";

const API = "https://registry.npmjs.org/-/v1/search";

interface NpmObject {
  package: {
    name: string;
    version: string;
    description?: string;
    keywords?: string[];
    date?: string;
    links?: { npm?: string };
    publisher?: { username?: string };
  };
  score?: { final?: number };
  downloads?: { monthly?: number; weekly?: number };
}

export async function searchNpm(
  q: string,
  opts: SearchOptions,
): Promise<SourceResult> {
  // npm search supports the `keywords:` qualifier inside the text query;
  // packages tag their implementation language as a keyword (e.g. "typescript").
  const text = opts.language
    ? `${q} keywords:${opts.language.toLowerCase()}`
    : q;
  const params = new URLSearchParams({
    text,
    size: String(opts.perSource),
  });
  if (opts.sort === "stars") params.set("popularity", "1.0");

  const data = await fetchJson<{ objects: NpmObject[]; total: number }>(
    `${API}?${params}`,
  );
  let objects = data.objects;
  if (opts.sort === "updated") {
    objects = [...objects].sort(
      (a, b) =>
        new Date(b.package.date ?? 0).getTime() -
        new Date(a.package.date ?? 0).getTime(),
    );
  }
  const items: SearchItem[] = objects.map((obj) => ({
    id: `npm-${obj.package.name}`,
    source: "npm",
    kind: "package",
    title: obj.package.name,
    description: obj.package.description ?? null,
    url:
      obj.package.links?.npm ??
      `https://www.npmjs.com/package/${obj.package.name}`,
    version: obj.package.version,
    downloads: obj.downloads?.monthly ?? obj.downloads?.weekly ?? null,
    score:
      typeof obj.score?.final === "number"
        ? Math.round(obj.score.final <= 1 ? obj.score.final * 100 : obj.score.final)
        : null,
    owner: obj.package.publisher?.username ?? null,
    updatedAt: obj.package.date ?? null,
    tags: (obj.package.keywords ?? []).slice(0, 6),
  }));
  return { items, totalCount: data.total };
}
