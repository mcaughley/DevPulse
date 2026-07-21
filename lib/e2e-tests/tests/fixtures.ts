export function searchItem(overrides: Record<string, unknown> = {}) {
  return {
    id: "gh-1",
    source: "github",
    kind: "repo",
    title: "facebook/react",
    description: "The library for web and native user interfaces.",
    url: "https://github.com/facebook/react",
    language: "JavaScript",
    stars: 231000,
    downloads: null,
    answers: null,
    isAnswered: null,
    score: null,
    version: null,
    owner: "facebook",
    avatarUrl: null,
    updatedAt: "2026-07-01T00:00:00Z",
    tags: [],
    ...overrides,
  };
}

export const happySearchResponse = {
  query: "react",
  groups: [
    {
      source: "github",
      items: [
        searchItem(),
        searchItem({ id: "gh-2", title: "vercel/next.js", description: "The React framework.", stars: 128000, owner: "vercel" }),
      ],
      totalCount: 2,
    },
    {
      source: "npm",
      items: [
        searchItem({
          id: "npm-1",
          source: "npm",
          kind: "package",
          title: "react",
          description: "React is a JavaScript library for building user interfaces.",
          url: "https://www.npmjs.com/package/react",
          stars: null,
          downloads: 25000000,
          version: "19.1.0",
          owner: null,
        }),
      ],
      totalCount: 1,
    },
    {
      source: "stackoverflow",
      items: [
        searchItem({
          id: "so-1",
          source: "stackoverflow",
          kind: "question",
          title: "How to use React hooks correctly?",
          url: "https://stackoverflow.com/q/1",
          stars: null,
          language: null,
          answers: 12,
          isAnswered: true,
          owner: null,
        }),
      ],
      totalCount: 341,
    },
  ],
  tookMs: 42,
};

export const partialFailureSearchResponse = {
  query: "react",
  groups: [
    {
      source: "github",
      items: [searchItem()],
      totalCount: 1,
    },
    {
      source: "gitlab",
      items: [],
      totalCount: 0,
      error: "GitLab API rate limit exceeded",
    },
  ],
  tookMs: 55,
};

export const repoDetailsResponse = {
  source: "github",
  fullName: "facebook/react",
  description: "The library for web and native user interfaces.",
  url: "https://github.com/facebook/react",
  homepage: "https://react.dev",
  stars: 231000,
  forks: 47000,
  openIssues: 900,
  language: "JavaScript",
  license: "MIT",
  owner: "facebook",
  avatarUrl: null,
  topics: ["react", "frontend"],
  createdAt: "2013-05-24T00:00:00Z",
  updatedAt: "2026-07-20T00:00:00Z",
  readme: "# React\n\nA JavaScript library for building user interfaces.",
};

function niche(rank: number, name: string) {
  return {
    rank,
    name,
    category: "Developer Tools",
    thesis: `${name} is an under-served market with strong demand signals.`,
    aiCase: "AI agents can automate the core workflow end to end.",
    starterPrompts: ["Build an MVP that solves the core problem."],
    businessModel: "B2B SaaS subscription",
    agentType: "Autonomous workflow agent",
    platforms: ["web"],
    keyword: name.toLowerCase().replace(/\s+/g, "-"),
    competitionRepoCount: 12,
    competitionLabel: "Low competition",
    scannedAt: "2026-07-21T00:00:00Z",
  };
}

export const nicheReportResponse = {
  generatedAt: "2026-07-21T08:00:00Z",
  scannedCount: 2,
  totalCount: 2,
  niches: [niche(1, "Legacy COBOL Modernization"), niche(2, "IoT Fleet Debugging")],
};

export const trendsOverviewResponse = {
  generatedAt: "2026-07-21T06:00:00Z",
  trendingRepos: [
    {
      fullName: "openai/agents-sdk",
      description: "Build production AI agents.",
      url: "https://github.com/openai/agents-sdk",
      stars: 54000,
      language: "Python",
      avatarUrl: null,
      createdAt: "2026-04-01T00:00:00Z",
    },
  ],
  languageShare: [
    { language: "TypeScript", count: 5200, percent: 48 },
    { language: "Python", count: 4100, percent: 38 },
    { language: "Rust", count: 1500, percent: 14 },
  ],
  activity: [
    { month: "2026-05", newRepos: 1200 },
    { month: "2026-06", newRepos: 1450 },
    { month: "2026-07", newRepos: 1600 },
  ],
  topTools: [
    {
      name: "gpt-6-codex",
      source: "huggingface",
      url: "https://huggingface.co/openai/gpt-6-codex",
      description: "Frontier coding model.",
      metricLabel: "downloads",
      metricValue: 8200000,
      language: null,
    },
  ],
};

export const trendsCommentaryResponse = {
  commentary: "Agentic coding tools dominated July, with TypeScript holding the language lead.",
  generatedAt: "2026-07-21T06:05:00Z",
};
