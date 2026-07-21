import { Router, type IRouter } from "express";
import {
  GetTrendsCommentaryResponse,
  GetTrendsOverviewResponse,
} from "@workspace/api-zod";
import { errorMessage } from "../lib/http";
import { getTrendsCommentary, getTrendsOverview } from "../lib/trends";

const router: IRouter = Router();

router.get("/trends/overview", async (req, res): Promise<void> => {
  try {
    const overview = await getTrendsOverview();
    res.json(GetTrendsOverviewResponse.parse(overview));
  } catch (err) {
    req.log.warn({ err: errorMessage(err) }, "trends overview unavailable");
    res.status(503).json({
      error:
        "Trend data is temporarily unavailable (upstream rate limits). Try again in a minute.",
    });
  }
});

router.get("/trends/commentary", async (req, res): Promise<void> => {
  try {
    const commentary = await getTrendsCommentary();
    res.json(GetTrendsCommentaryResponse.parse(commentary));
  } catch (err) {
    req.log.warn({ err: errorMessage(err) }, "trends commentary unavailable");
    res.status(503).json({
      error: "Trend commentary is temporarily unavailable. Try again shortly.",
    });
  }
});

export default router;
