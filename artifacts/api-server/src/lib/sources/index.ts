import { getGitHubToken } from "../githubAuth";
import { searchGithubRepos } from "./github";
import { searchGitlabProjects } from "./gitlab";
import { searchHuggingFace } from "./huggingface";
import { searchNpm } from "./npmreg";
import { searchStackOverflow } from "./stackoverflow";
import type { SearchOptions, Source, SourceResult } from "./types";

export * from "./types";

export async function searchSource(
  source: Source,
  q: string,
  opts: SearchOptions,
): Promise<SourceResult> {
  switch (source) {
    case "github":
      return searchGithubRepos(q, opts, await getGitHubToken());
    case "gitlab":
      return searchGitlabProjects(q, opts);
    case "stackoverflow":
      return searchStackOverflow(q, opts);
    case "npm":
      return searchNpm(q, opts);
    case "huggingface":
      return searchHuggingFace(q, opts);
  }
}
