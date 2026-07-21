export type Source =
  | "github"
  | "gitlab"
  | "stackoverflow"
  | "npm"
  | "huggingface";

export const ALL_SOURCES: Source[] = [
  "github",
  "gitlab",
  "stackoverflow",
  "npm",
  "huggingface",
];

export interface SearchItem {
  id: string;
  source: Source;
  kind: "repo" | "question" | "package" | "model";
  title: string;
  description?: string | null;
  url: string;
  language?: string | null;
  stars?: number | null;
  downloads?: number | null;
  answers?: number | null;
  isAnswered?: boolean | null;
  score?: number | null;
  version?: string | null;
  owner?: string | null;
  avatarUrl?: string | null;
  updatedAt?: string | null;
  tags: string[];
}

export interface SourceResult {
  items: SearchItem[];
  totalCount: number;
}

export type SortMode = "relevance" | "stars" | "updated";

export interface SearchOptions {
  language?: string | undefined;
  sort: SortMode;
  perSource: number;
}

export interface RepoDetails {
  source: "github" | "gitlab";
  fullName: string;
  description?: string | null;
  url: string;
  homepage?: string | null;
  stars: number;
  forks: number;
  openIssues?: number | null;
  language?: string | null;
  license?: string | null;
  owner: string;
  avatarUrl?: string | null;
  topics: string[];
  createdAt?: string | null;
  updatedAt?: string | null;
  readme?: string | null;
}
