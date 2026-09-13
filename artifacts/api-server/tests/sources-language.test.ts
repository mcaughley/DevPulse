import { beforeEach, describe, expect, it, vi } from "vitest";

// Capture every URL requested by the source adapters.
const requestedUrls: string[] = [];

vi.mock("../src/lib/http", () => ({
  fetchJson: vi.fn(async (url: string) => {
    requestedUrls.push(url);
    // Empty array with extra props satisfies every adapter's expected shape
    // (HF expects a bare array; the rest expect objects with items/objects).
    return Object.assign([], { total_count: 0, items: [], objects: [], total: 0 });
  }),
  fetchJsonWithHeaders: vi.fn(async (url: string) => {
    requestedUrls.push(url);
    return { data: [], headers: new Headers() };
  }),
  fetchText: vi.fn(async () => ""),
  HttpError: class HttpError extends Error {
    constructor(public status: number, message: string) {
      super(message);
    }
  },
}));

import { searchGithubRepos } from "../src/lib/sources/github";
import { searchGitlabProjects } from "../src/lib/sources/gitlab";
import { searchHuggingFace } from "../src/lib/sources/huggingface";
import { searchNpm } from "../src/lib/sources/npmreg";
import { searchStackOverflow } from "../src/lib/sources/stackoverflow";
import type { SearchOptions } from "../src/lib/sources/types";

const opts: SearchOptions = { language: "TypeScript", sort: "relevance", perSource: 5 };
const noLang: SearchOptions = { sort: "relevance", perSource: 5 };

beforeEach(() => {
  requestedUrls.length = 0;
});

describe("language filter propagation per source", () => {
  it("github repos add a language qualifier", async () => {
    await searchGithubRepos("react", opts, null);
    expect(decodeURIComponent(requestedUrls[0])).toContain('language:"TypeScript"');
  });

  it("gitlab uses with_programming_language", async () => {
    await searchGitlabProjects("react", opts);
    expect(requestedUrls[0]).toContain("with_programming_language=TypeScript");
  });

  it("stackoverflow filters by tag", async () => {
    await searchStackOverflow("react", opts);
    expect(requestedUrls[0]).toContain("tagged=typescript");
  });

  it("npm adds a keywords qualifier", async () => {
    await searchNpm("react", opts);
    expect(decodeURIComponent(requestedUrls[0].replace(/\+/g, " "))).toContain(
      "keywords:typescript",
    );
  });

  it("hugging face filters by tag", async () => {
    await searchHuggingFace("react", opts);
    expect(requestedUrls[0]).toContain("filter=typescript");
  });

  it("no language param leaves requests unfiltered", async () => {
    await searchNpm("react", noLang);
    await searchHuggingFace("react", noLang);
    expect(requestedUrls[0]).not.toContain("keywords");
    expect(requestedUrls[1]).not.toContain("filter=");
  });
});
