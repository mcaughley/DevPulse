import { Router, type IRouter } from "express";
import healthRouter from "./health";
import searchRouter from "./search";
import repoRouter from "./repo";
import aiRouter from "./ai";
import trendsRouter from "./trends";
import nichesRouter from "./niches";
import historyRouter from "./history";

const router: IRouter = Router();

router.use(healthRouter);
router.use(searchRouter);
router.use(repoRouter);
router.use(aiRouter);
router.use(trendsRouter);
router.use(nichesRouter);
router.use(historyRouter);

export default router;
