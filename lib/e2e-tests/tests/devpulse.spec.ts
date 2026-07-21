import { test, expect, type Page } from "@playwright/test";
import {
  happySearchResponse,
  partialFailureSearchResponse,
  repoDetailsResponse,
  nicheReportResponse,
  trendsOverviewResponse,
  trendsCommentaryResponse,
} from "./fixtures";

type ApiOverrides = Record<
  string,
  { status?: number; body: unknown } | ((url: URL) => { status?: number; body: unknown })
>;

/**
 * Intercepts every /api/* request from the browser and serves deterministic
 * fixtures, so the e2e tests exercise the real UI without depending on the
 * five external APIs or AI generation.
 */
async function mockApi(page: Page, overrides: ApiOverrides = {}) {
  await page.route("**/api/**", async (route) => {
    const url = new URL(route.request().url());
    const path = url.pathname.replace(/^.*\/api\//, "/");

    const custom = overrides[path];
    if (custom) {
      const r = typeof custom === "function" ? custom(url) : custom;
      await route.fulfill({ status: r.status ?? 200, json: r.body as object });
      return;
    }

    // Sensible defaults so unrelated widgets don't break pages under test.
    const defaults: Record<string, { status?: number; body: unknown }> = {
      "/searches/recent": { body: [] },
      "/search": { body: happySearchResponse },
      "/search/code": { body: { items: [], totalCount: 0, authRequired: true } },
      "/repo": { body: repoDetailsResponse },
      "/niches": { body: nicheReportResponse },
      "/trends/overview": { body: trendsOverviewResponse },
      "/trends/commentary": { body: trendsCommentaryResponse },
      "/ai/assist": { body: { refinedQuery: "react", explanation: "n/a", keywords: [] } },
      "/ai/summarize": { body: { summary: "Mock AI summary of top results." } },
      "/healthz": { body: { ok: true } },
    };
    const match = defaults[path];
    if (match) {
      await route.fulfill({ status: match.status ?? 200, json: match.body as object });
    } else {
      await route.fulfill({ status: 404, json: { error: `no mock for ${path}` } });
    }
  });
}

async function runSearch(page: Page, query = "react") {
  await page.goto("/");
  const input = page.getByPlaceholder("Search repos, packages, answers, models...");
  await expect(input).toBeVisible();
  await input.fill(query);
  await input.press("Enter");
}

test.describe("federated search", () => {
  test("happy path renders grouped results from multiple sources", async ({ page }) => {
    await mockApi(page);
    await runSearch(page);

    await expect(page.getByRole("heading", { name: "GitHub Repos" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "npm Packages" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Stack Overflow" })).toBeVisible();

    await expect(page.getByRole("heading", { name: "facebook/react" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "vercel/next.js" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "How to use React hooks correctly?" })).toBeVisible();

    // No per-source error badges in the happy path.
    await expect(page.getByText("Source returned partial error")).toHaveCount(0);
  });

  test("one failing source shows a per-source error without breaking others", async ({ page }) => {
    await mockApi(page, { "/search": { body: partialFailureSearchResponse } });
    await runSearch(page);

    // GitLab group surfaces its error badge...
    await expect(page.getByText("Source returned partial error")).toBeVisible();
    // ...while GitHub results still render normally.
    await expect(page.getByRole("heading", { name: "facebook/react" })).toBeVisible();
    // The page-level failure banner must NOT appear.
    await expect(page.getByText("Failed to execute search")).toHaveCount(0);
  });

  test("repo details modal opens from a result card", async ({ page }) => {
    await mockApi(page);
    await runSearch(page);

    await page.getByRole("heading", { name: "facebook/react" }).first().click();

    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText("facebook/react").first()).toBeVisible();
    await expect(dialog.getByText("MIT")).toBeVisible();
  });
});

test.describe("niches page", () => {
  test("shows the generating state when the report returns 503", async ({ page }) => {
    await mockApi(page, {
      "/niches": { status: 503, body: { error: "Generating report" } },
    });
    await page.goto("/niches");

    await expect(page.getByRole("heading", { name: "Synthesizing Market Gaps" })).toBeVisible();
    await expect(page.getByText("This typically takes about 60 seconds")).toBeVisible();
  });

  test("renders the ranked niche list when the report is ready", async ({ page }) => {
    await mockApi(page);
    await page.goto("/niches");

    await expect(page.getByRole("heading", { name: "Top 30 AI Coding Niches" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Legacy COBOL Modernization" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "IoT Fleet Debugging" })).toBeVisible();
    // Ranks are rendered zero-padded.
    await expect(page.getByText("01", { exact: true })).toBeVisible();
  });
});

test.describe("trends page", () => {
  test("renders charts and commentary from the cached snapshot", async ({ page }) => {
    await mockApi(page);
    await page.goto("/trends");

    await expect(page.getByRole("heading", { name: "AI Coding Trends" })).toBeVisible();
    await expect(page.getByText("Agentic coding tools dominated July", { exact: false })).toBeVisible();

    // Recharts renders SVG surfaces for the bar and pie charts.
    await expect(page.locator("svg.recharts-surface").first()).toBeVisible();
    expect(await page.locator("svg.recharts-surface").count()).toBeGreaterThanOrEqual(2);

    await expect(page.getByText("openai/agents-sdk")).toBeVisible();
    await expect(page.getByText("gpt-6-codex")).toBeVisible();
  });
});
