import { fetchJson } from "../http";
import type { SearchItem, SearchOptions, SourceResult } from "./types";

const API = "https://api.stackexchange.com/2.3";

interface SoQuestion {
  question_id: number;
  title: string;
  link: string;
  score: number;
  answer_count: number;
  is_answered: boolean;
  last_activity_date?: number;
  tags?: string[];
  owner?: { display_name?: string; profile_image?: string };
}

function decodeEntities(s: string): string {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&#x27;/gi, "'");
}

export async function searchStackOverflow(
  q: string,
  opts: SearchOptions,
): Promise<SourceResult> {
  const sort =
    opts.sort === "stars"
      ? "votes"
      : opts.sort === "updated"
        ? "activity"
        : "relevance";
  const params = new URLSearchParams({
    site: "stackoverflow",
    order: "desc",
    sort,
    q,
    pagesize: String(opts.perSource),
  });
  if (opts.language) params.set("tagged", opts.language.toLowerCase());

  const data = await fetchJson<{ items: SoQuestion[]; has_more?: boolean }>(
    `${API}/search/advanced?${params}`,
  );
  const items: SearchItem[] = data.items.map((question) => ({
    id: `so-${question.question_id}`,
    source: "stackoverflow",
    kind: "question",
    title: decodeEntities(question.title),
    description: null,
    url: question.link,
    score: question.score,
    answers: question.answer_count,
    isAnswered: question.is_answered,
    owner: question.owner?.display_name
      ? decodeEntities(question.owner.display_name)
      : null,
    avatarUrl: question.owner?.profile_image ?? null,
    updatedAt: question.last_activity_date
      ? new Date(question.last_activity_date * 1000).toISOString()
      : null,
    tags: (question.tags ?? []).slice(0, 6),
  }));
  return { items, totalCount: items.length };
}
