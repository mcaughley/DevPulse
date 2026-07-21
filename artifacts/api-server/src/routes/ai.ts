import { Router, type IRouter } from "express";
import {
  AiAssistBody,
  AiAssistResponse,
  AiSummarizeBody,
  AiSummarizeResponse,
} from "@workspace/api-zod";
import { aiAssist, aiSummarize } from "../lib/ai";
import { errorMessage } from "../lib/http";
import type { SearchItem } from "../lib/sources/types";

const router: IRouter = Router();

router.post("/ai/assist", async (req, res): Promise<void> => {
  const parsed = AiAssistBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  try {
    const result = await aiAssist(parsed.data.query);
    res.json(AiAssistResponse.parse(result));
  } catch (err) {
    req.log.error({ err: errorMessage(err) }, "ai assist failed");
    res.status(502).json({ error: "AI assist is unavailable right now" });
  }
});

router.post("/ai/summarize", async (req, res): Promise<void> => {
  const parsed = AiSummarizeBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  try {
    const summary = await aiSummarize(
      parsed.data.query,
      parsed.data.items as SearchItem[],
    );
    res.json(AiSummarizeResponse.parse({ summary }));
  } catch (err) {
    req.log.error({ err: errorMessage(err) }, "ai summarize failed");
    res.status(502).json({ error: "AI summary is unavailable right now" });
  }
});

export default router;
