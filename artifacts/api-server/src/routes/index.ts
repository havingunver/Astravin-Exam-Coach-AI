import { Router, type IRouter } from "express";
import healthRouter from "./health";
import studentsRouter from "./students";
import subjectsRouter from "./subjects";
import studyPlansRouter from "./study_plans";
import sessionsRouter from "./sessions";
import coachRouter from "./coach";
import dashboardRouter from "./dashboard";

const router: IRouter = Router();

router.use(healthRouter);
router.use(studentsRouter);
router.use(subjectsRouter);
router.use(studyPlansRouter);
router.use(sessionsRouter);
router.use(coachRouter);
router.use(dashboardRouter);

export default router;
