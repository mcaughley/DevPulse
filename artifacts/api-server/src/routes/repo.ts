import { Router, type IRouter } from "express";
import {
  GetRepoDetailsQueryParams,
  GetRepoDetailsResponse,
} from "@workspace/api-zod";
import { getGitHubToken } from "../lib/githubAuth";
import { errorMessage, HttpError } from "../lib/http";
import { getGithubRepoDetails } from "../lib/sources/github";
import { getGitlabRepoDetails } from "../lib/sources/gitlab";

const router: IRouter = Router();

router.get("/repo", async (req, res): Promise<void> => {
  const parsed = GetRepoDetailsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { source, fullName } = parsed.data;
  try {
    const details =
      source === "github"
        ? await getGithubRepoDetails(fullName, await getGitHubToken())
        : await getGitlabRepoDetails(fullName);
    res.json(GetRepoDetailsResponse.parse(details));
  } catch (err) {
    if (err instanceof HttpError && err.status === 404) {
      res.status(404).json({ error: `Repository ${fullName} not found` });
      return;
    }
    req.log.warn({ err: errorMessage(err) }, "repo details failed");
    res.status(502).json({ error: errorMessage(err) });
  }
});

export default router;
