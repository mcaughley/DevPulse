import { openai } from "@workspace/integrations-openai-ai-server";
import type { SearchItem } from "./sources/types";

const MODEL = "gpt-5.6-terra";

function parseJson<T>(raw: string): T {
  const trimmed = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/```\s*$/, "");
  return JSON.parse(trimmed) as T;
}

async function chat(
  system: string,
  user: string,
  json: boolean,
  maxTokens = 8192,
): Promise<string> {
  const completion = await openai.chat.completions.create({
    model: MODEL,
    max_completion_tokens: maxTokens,
    ...(json ? { response_format: { type: "json_object" as const } } : {}),
    messages: [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
  });
  const content = completion.choices[0]?.message?.content;
  if (!content) throw new Error("AI returned an empty response");
  return content;
}

export interface AssistResult {
  refinedQuery: string;
  keywords: string[];
  suggestedLanguage?: string | null;
  explanation: string;
}

export async function aiAssist(query: string): Promise<AssistResult> {
  const raw = await chat(
    'You turn natural-language developer questions into effective search queries for code hubs (GitHub, GitLab, Stack Overflow, npm, Hugging Face). Respond only with JSON: {"refinedQuery": string (short keyword query, no qualifiers), "keywords": string[] (3-6), "suggestedLanguage": string|null (a programming language name if one is clearly implied, else null), "explanation": string (one sentence on how you interpreted the question)}.',
    query,
    true,
  );
  const parsed = parseJson<AssistResult>(raw);
  return {
    refinedQuery: parsed.refinedQuery || query,
    keywords: Array.isArray(parsed.keywords) ? parsed.keywords.slice(0, 6) : [],
    suggestedLanguage: parsed.suggestedLanguage ?? null,
    explanation: parsed.explanation || "Refined for keyword search.",
  };
}

export async function aiSummarize(
  query: string,
  items: SearchItem[],
): Promise<string> {
  const digest = items.slice(0, 20).map((item) => ({
    source: item.source,
    kind: item.kind,
    title: item.title,
    description: item.description?.slice(0, 160) ?? null,
    stars: item.stars ?? undefined,
    downloads: item.downloads ?? undefined,
    answers: item.answers ?? undefined,
    tags: item.tags.slice(0, 4),
  }));
  return chat(
    "You are a senior developer summarizing federated search results from GitHub, GitLab, Stack Overflow, npm, and Hugging Face. In 3-5 sentences of plain prose (no markdown, no lists), tell the searcher what the strongest options are, how they differ, and which to start with. Be concrete and name the top results.",
    `Query: ${query}\n\nResults:\n${JSON.stringify(digest)}`,
    false,
  );
}

export async function aiTrendCommentary(overview: unknown): Promise<string> {
  return chat(
    "You are a technology analyst writing a brief for developers about the current state of AI coding, based strictly on the statistics provided. 120-180 words of plain prose (no markdown). Note what is rising, what dominates, and one non-obvious observation. Never invent numbers not present in the data.",
    JSON.stringify(overview),
    false,
  );
}

export interface GeneratedNiche {
  name: string;
  category: string;
  thesis: string;
  aiCase: string;
  starterPrompts: string[];
  businessModel: string;
  agentType: string;
  platforms: string[];
  keyword: string;
}

export async function generateNiches(): Promise<GeneratedNiche[]> {
  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      return await generateNichesOnce();
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError;
}

async function generateNichesOnce(): Promise<GeneratedNiche[]> {
  const raw = await chat(
    'You are a pragmatic market analyst for AI-powered software businesses. You identify niches that are strong candidates for AI integration but are NOT yet swamped by AI startups and wrapper apps. Avoid saturated spaces: generic chatbots, generic code assistants, resume builders, marketing copy generators, todo apps, generic RAG-over-docs. Favor unglamorous vertical workflows with real budgets: compliance, logistics, field operations, legacy industries, niche professions, regulated paperwork. Respond only with JSON.',
    `Produce exactly 30 niches as JSON: {"niches": [{...}]}. Each niche object:
- "name": short product-style name for the niche (not a company name)
- "category": industry vertical
- "thesis": 2-3 sentences on why this niche is under-served and still open today
- "aiCase": 2-3 sentences on why it is a PRIMARY candidate for AI integration right now (what AI unlocks that was impossible or uneconomical before)
- "starterPrompts": exactly 3 complete prompts a founder could paste into an AI coding agent to start building the MVP. Each specific about features, data model, and target user. 25-60 words each.
- "businessModel": one line recommending a business structure (e.g. "micro-SaaS, $29-99/mo subscription", "usage-based API", "B2B pilot then annual license", "open-core with hosted tier", "marketplace take-rate")
- "agentType": which AI coding agent setup fits the target platform (e.g. "full-stack web app agent", "mobile app agent (React Native/Expo)", "backend/API agent", "data pipeline agent", "browser automation agent", "CLI tool agent")
- "platforms": 1-3 target platforms (e.g. "web", "mobile", "API", "desktop", "Slack app", "browser extension")
- "keyword": 2-4 word lowercase phrase for searching GitHub for existing projects in this niche (used to measure real competition)
Spread across at least 12 distinct categories. Rank by opportunity: strongest first.`,
    true,
    16_384,
  );
  const parsed = parseJson<{ niches?: GeneratedNiche[] } | GeneratedNiche[]>(
    raw,
  );
  const niches = Array.isArray(parsed) ? parsed : (parsed.niches ?? []);
  if (!Array.isArray(niches) || niches.length < 20) {
    throw new Error(
      `AI produced ${Array.isArray(niches) ? niches.length : 0} niches; expected 30`,
    );
  }
  return niches.slice(0, 30).map((n) => ({
    name: String(n.name ?? "").slice(0, 120),
    category: String(n.category ?? "General").slice(0, 80),
    thesis: String(n.thesis ?? ""),
    aiCase: String(n.aiCase ?? ""),
    starterPrompts: (Array.isArray(n.starterPrompts) ? n.starterPrompts : [])
      .slice(0, 3)
      .map(String),
    businessModel: String(n.businessModel ?? ""),
    agentType: String(n.agentType ?? ""),
    platforms: (Array.isArray(n.platforms) ? n.platforms : []).slice(0, 3).map(String),
    keyword: String(n.keyword ?? n.name ?? "").toLowerCase().slice(0, 60),
  }));
}
