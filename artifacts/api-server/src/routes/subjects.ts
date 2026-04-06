import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, subjectsTable, topicsTable } from "@workspace/db";
import {
  CreateSubjectBody,
  GetSubjectParams,
  CreateTopicParams,
  CreateTopicBody,
  UpdateTopicParams,
  UpdateTopicBody,
  DeleteTopicParams,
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

async function getSubjectWithTopics(id: number) {
  const [subject] = await db.select().from(subjectsTable).where(eq(subjectsTable.id, id));
  if (!subject) return null;
  const topics = await db.select().from(topicsTable).where(eq(topicsTable.subjectId, id));
  return serializeDates({ ...subject, topics: topics.map(t => serializeDates(t as unknown as Record<string, unknown>)) });
}

router.get("/subjects", async (req, res): Promise<void> => {
  const subjects = await db.select().from(subjectsTable).orderBy(subjectsTable.createdAt);
  const result = await Promise.all(subjects.map(async (s) => {
    const topics = await db.select().from(topicsTable).where(eq(topicsTable.subjectId, s.id));
    return serializeDates({ ...s, topics: topics.map(t => serializeDates(t as unknown as Record<string, unknown>)) });
  }));
  res.json(result);
});

router.post("/subjects", async (req, res): Promise<void> => {
  const parsed = CreateSubjectBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [subject] = await db.insert(subjectsTable).values(parsed.data).returning();
  res.status(201).json(serializeDates({ ...subject, topics: [] } as unknown as Record<string, unknown>));
});

router.get("/subjects/:id", async (req, res): Promise<void> => {
  const params = GetSubjectParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const subject = await getSubjectWithTopics(params.data.id);
  if (!subject) {
    res.status(404).json({ error: "Subject not found" });
    return;
  }
  res.json(subject);
});

router.post("/subjects/:id/topics", async (req, res): Promise<void> => {
  const params = CreateTopicParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = CreateTopicBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [topic] = await db.insert(topicsTable).values({ ...parsed.data, subjectId: params.data.id }).returning();
  res.status(201).json(serializeDates(topic as unknown as Record<string, unknown>));
});

router.patch("/topics/:id", async (req, res): Promise<void> => {
  const params = UpdateTopicParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateTopicBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [topic] = await db
    .update(topicsTable)
    .set(parsed.data)
    .where(eq(topicsTable.id, params.data.id))
    .returning();
  if (!topic) {
    res.status(404).json({ error: "Topic not found" });
    return;
  }
  res.json(serializeDates(topic as unknown as Record<string, unknown>));
});

router.delete("/topics/:id", async (req, res): Promise<void> => {
  const params = DeleteTopicParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  await db.delete(topicsTable).where(eq(topicsTable.id, params.data.id));
  res.sendStatus(204);
});

export default router;
