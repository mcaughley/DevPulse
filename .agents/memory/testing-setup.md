---
name: Testing setup for DevPulse
description: How e2e and API tests work here — Playwright uses nix chromium, external APIs are mocked at the browser /api layer
---

# Testing setup

- **E2E** lives in `lib/e2e-tests` (Playwright). External source base URLs are hardcoded in the api-server, so e2e tests mock at the browser level: `page.route("**/api/**")` serves fixtures for every `/api/*` path. Frontend must be running (devpulse workflow) at `http://localhost:80`.
  **Why:** server-side fetches can't be intercepted from the browser and there are no base-URL env overrides.
  **How to apply:** new e2e tests should extend the `mockApi()` dispatcher in `tests/devpulse.spec.ts`; keep fixtures in `tests/fixtures.ts` matched to the zod schemas in `lib/api-zod`.
- **Playwright browsers are NOT downloaded** — `playwright install` doesn't work well on Replit. The config uses the nix `chromium` binary via `launchOptions.executablePath` (`which chromium`). Keep the `chromium` system dependency installed.
- **API tests** are vitest + supertest in `artifacts/api-server/tests`, importing the express app directly (no port). To make `authRequired: true` deterministic, delete `REPLIT_CONNECTORS_HOSTNAME`/`REPL_IDENTITY`/`WEB_REPL_RENEWAL` *before* importing the app (githubAuth caches per-process).
- Validation commands registered: `api-tests` and `e2e` (e2e needs the devpulse workflow up).
