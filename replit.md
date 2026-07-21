# DevPulse

AI-powered federated search engine for developers plus live AI-coding trend intelligence.

## What it does
- **Search (`/`)** — one query sweeps GitHub, GitLab, Stack Overflow, npm, and Hugging Face, with per-source grouping, filters (sources, language, sort), AI query refinement, and AI result summaries. GitHub code search with snippets unlocks when the user connects the GitHub integration (anonymous access otherwise). Repo details modal with README preview. Recent searches persist in Postgres.
- **Trends (`/trends`)** — statistical dashboard on AI coding: trending AI repos (last 90 days), language share, monthly new-AI-repo counts, top tools/models leaderboard, and AI-written commentary. Computed from GitHub + Hugging Face APIs, cached 6h in the `snapshots` table.
- **Niches (`/niches`)** — "Top 30 AI Coding Niches": AI-generated report of under-served niches still prime for AI integration. Each niche: thesis, AI case, 3 copy-paste starter prompts for coding agents, business-structure and agent-type recommendations, and a live GitHub competition scan (repo counts per keyword) that streams in progressively. Regenerate on demand.

## Architecture
- pnpm monorepo. Artifacts: `artifacts/devpulse` (React+Vite web, port 21976, previewPath `/`), `artifacts/api-server` (Express 5, mounted at `/api`).
- Contract-first: `lib/api-spec/openapi.yaml` → orval codegen → `lib/api-client-react` (TanStack Query hooks) + `lib/api-zod` (route validation). Run `pnpm --filter @workspace/api-spec run codegen` after spec changes.
- DB (Drizzle + Postgres): `recent_searches`, `snapshots` (generic jsonb cache keyed by string: `trends:overview`, `trends:commentary`, `niches:report`).
- AI: Replit AI Integrations OpenAI proxy via `@workspace/integrations-openai-ai-server` (`gpt-5.6-terra`), no user API key needed. Used for query assist, result summaries, trend commentary, niche generation.
- Hub clients in `artifacts/api-server/src/lib/sources/` — each source fails independently (per-group `error` field), never the whole search.
- GitHub auth: optional Replit GitHub connector token via `src/lib/githubAuth.ts` (falls back to anonymous; code search requires the connection and returns `authRequired: true` without it).
- Rate limiting: background GitHub search calls (trends compute + niche competition scan) are serialized through `src/lib/ghQueue.ts` to stay inside 10 req/min anonymous (30/min with token).

## Gotchas
- GitHub repo-search API does not support parentheses in queries — keep OR chains flat or results are silently empty.
- The niche competition scan resumes automatically on server restart (via `getNicheReport`).
- Niche generation uses `max_completion_tokens: 16384` — the 30-item JSON output plus model reasoning exceeds 8192.

## User preferences
- (none recorded yet)
