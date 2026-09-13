import { fetchJson } from "../http";
import type { SearchItem, SearchOptions, SourceResult } from "./types";

const API = "https://huggingface.co/api";

interface HfModel {
  id: string;
  likes?: number;
  downloads?: number;
  pipeline_tag?: string;
  tags?: string[];
  lastModified?: string;
}

function mapModel(model: HfModel): SearchItem {
  const tags = [
    ...(model.pipeline_tag ? [model.pipeline_tag] : []),
    ...(model.tags ?? []).filter(
      (t) => /^[a-z0-9-]+$/i.test(t) && t.length <= 24 && !t.includes(":"),
    ),
  ].slice(0, 6);
  return {
    id: `hf-${model.id}`,
    source: "huggingface",
    kind: "model",
    title: model.id,
    description: model.pipeline_tag ? `Pipeline: ${model.pipeline_tag}` : null,
    url: `https://huggingface.co/${model.id}`,
    stars: model.likes ?? null,
    downloads: model.downloads ?? null,
    owner: model.id.includes("/") ? model.id.split("/")[0] : null,
    updatedAt: model.lastModified ?? null,
    tags,
  };
}

export async function searchHuggingFace(
  q: string,
  opts: SearchOptions,
): Promise<SourceResult> {
  const params = new URLSearchParams({
    search: q,
    limit: String(opts.perSource),
  });
  // HF models carry library/language tags (e.g. "python", "rust"); the
  // `filter` param restricts results to models tagged with that value.
  if (opts.language) params.set("filter", opts.language.toLowerCase());
  if (opts.sort === "stars") {
    params.set("sort", "downloads");
    params.set("direction", "-1");
  } else if (opts.sort === "updated") {
    params.set("sort", "lastModified");
    params.set("direction", "-1");
  }
  const models = await fetchJson<HfModel[]>(`${API}/models?${params}`);
  return { items: models.map(mapModel), totalCount: models.length };
}

/** Top downloaded models for a topic — used by the trends dashboard. */
export async function topHuggingFaceModels(
  search: string,
  limit: number,
): Promise<HfModel[]> {
  const params = new URLSearchParams({
    search,
    limit: String(limit),
    sort: "downloads",
    direction: "-1",
  });
  return fetchJson<HfModel[]>(`${API}/models?${params}`);
}
