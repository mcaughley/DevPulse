---
name: External dev-hub API quirks
description: Non-obvious behaviors of GitHub/npm/StackExchange search APIs and AI proxy hit while building federated search
---

# External API quirks (learned July 2026)

- **GitHub repo search silently returns 0 results for parenthesized queries.** `(a OR b) qualifier:x` matches nothing — no error. Flat chains work: `a OR b qualifier:x` (qualifiers apply to the whole query).
  **Why:** cost an hour of debugging empty trends data; the API gives no syntax error.
  **How to apply:** any GitHub `/search/*` query — never use parentheses; test with `per_page=1` + `total_count` first.
- **GitHub anonymous search quota is 10 req/min shared per IP** — multiple background features (scans, stats) must share one serialized queue or they starve each other and user-facing search too.
- **npm registry search `score.final` changed scale** — used to be 0..1 float, now can be large numbers (400+). Branch on `<= 1` before scaling to a percent.
- **StackExchange search returns HTML-entity-encoded titles** (`&amp;`, `&#39;`) — decode before display; default filter has no total count.
- **Reasoning models (gpt-5.x via Replit AI proxy) can return empty `content`** when `max_completion_tokens` is fully consumed by internal reasoning — happens on large structured outputs (30-item JSON). Raise the cap (16k) for big JSON jobs and retry once on empty.
