import { Router, type IRouter } from "express";
import {
  GetNicheReportResponse,
  RefreshNicheReportResponse,
} from "@workspace/api-zod";
import { errorMessage } from "../lib/http";
import { getNicheReport, refreshNicheReport } from "../lib/niches";

const router: IRouter = Router();

router.get("/niches", async (req, res): Promise<void> => {
  try {
    const report = await getNicheReport();
    if (!report) {
      res.status(503).json({
        error:
          "Generating the Top 30 niche report — this takes about a minute on first load.",
      });
      return;
    }
    res.json(GetNicheReportResponse.parse(report));
  } catch (err) {
    req.log.error({ err: errorMessage(err) }, "niche report failed");
    res.status(503).json({ error: "Niche report is unavailable right now" });
  }
});

router.post("/niches", async (req, res): Promise<void> => {
  try {
    const report = await refreshNicheReport();
    res.json(RefreshNicheReportResponse.parse(report));
  } catch (err) {
    req.log.error({ err: errorMessage(err) }, "niche refresh failed");
    res.status(503).json({
      error: "Could not regenerate the niche report. Try again shortly.",
    });
  }
});

export default router;
