import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, studyPlansTable, studyTasksTable } from "@workspace/db";
import {
  CreateStudyPlanBody,
  GetStudyPlanParams,
  DeleteStudyPlanParams,
  CreateStudyTaskParams,
  CreateStudyTaskBody,
  UpdateStudyTaskParams,
  UpdateStudyTaskBody,
  DeleteStudyTaskParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

function serializeDates(obj: Record<string, unknown>): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v instanceof Date) result[k] = v.toISOString();
    else if (Array.isArray(v)) result[k] = v.map((item) => typeof item === "object" && item !== null ? serializeDates(item as Record<string, unknown>) : item);
    else result[k] = v;
  }
  return result;
}

async function getPlanWithTasks(id: number) {
  const [plan] = await db.select().from(studyPlansTable).where(eq(studyPlansTable.id, id));
  if (!plan) return null;
  const tasks = await db.select().from(studyTasksTable).where(eq(studyTasksTable.planId, id)).orderBy(studyTasksTable.scheduledDate);
  return serializeDates({ ...plan, tasks: tasks.map(t => serializeDates(t as unknown as Record<string, unknown>)) });
}

router.get("/study-plans", async (req, res): Promise<void> => {
  const plans = await db.select().from(studyPlansTable).orderBy(studyPlansTable.createdAt);
  const result = await Promise.all(plans.map(async (p) => {
    const tasks = await db.select().from(studyTasksTable).where(eq(studyTasksTable.planId, p.id)).orderBy(studyTasksTable.scheduledDate);
    return serializeDates({ ...p, tasks: tasks.map(t => serializeDates(t as unknown as Record<string, unknown>)) });
  }));
  res.json(result);
});

router.post("/study-plans", async (req, res): Promise<void> => {
  const parsed = CreateStudyPlanBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [plan] = await db.insert(studyPlansTable).values(parsed.data).returning();
  res.status(201).json(serializeDates({ ...plan, tasks: [] } as unknown as Record<string, unknown>));
});

router.get("/study-plans/:id", async (req, res): Promise<void> => {
  const params = GetStudyPlanParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const plan = await getPlanWithTasks(params.data.id);
  if (!plan) {
    res.status(404).json({ error: "Study plan not found" });
    return;
  }
  res.json(plan);
});

router.delete("/study-plans/:id", async (req, res): Promise<void> => {
  const params = DeleteStudyPlanParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  await db.delete(studyTasksTable).where(eq(studyTasksTable.planId, params.data.id));
  await db.delete(studyPlansTable).where(eq(studyPlansTable.id, params.data.id));
  res.sendStatus(204);
});

router.post("/study-plans/:id/tasks", async (req, res): Promise<void> => {
  const params = CreateStudyTaskParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = CreateStudyTaskBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [task] = await db.insert(studyTasksTable).values({ ...parsed.data, planId: params.data.id }).returning();
  res.status(201).json(serializeDates(task as unknown as Record<string, unknown>));
});

router.patch("/tasks/:id", async (req, res): Promise<void> => {
  const params = UpdateStudyTaskParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateStudyTaskBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const updateData: Record<string, unknown> = { ...parsed.data };
  if (parsed.data.isCompleted === true) {
    updateData.completedAt = new Date();
  } else if (parsed.data.isCompleted === false) {
    updateData.completedAt = null;
  }
  const [task] = await db
    .update(studyTasksTable)
    .set(updateData)
    .where(eq(studyTasksTable.id, params.data.id))
    .returning();
  if (!task) {
    res.status(404).json({ error: "Task not found" });
    return;
  }
  res.json(serializeDates(task as unknown as Record<string, unknown>));
});

router.delete("/tasks/:id", async (req, res): Promise<void> => {
  const params = DeleteStudyTaskParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  await db.delete(studyTasksTable).where(eq(studyTasksTable.id, params.data.id));
  res.sendStatus(204);
});

export default router;
