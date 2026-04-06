import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, studySessionsTable } from "@workspace/db";
import {
  CreateSessionBody,
  UpdateSessionParams,
  UpdateSessionBody,
  DeleteSessionParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

function serializeDates(obj: Record<string, unknown>): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    result[k] = v instanceof Date ? v.toISOString() : v;
  }
  return result;
}

router.get("/sessions", async (req, res): Promise<void> => {
  const sessions = await db.select().from(studySessionsTable).orderBy(studySessionsTable.studiedAt);
  res.json(sessions.map(s => serializeDates(s as unknown as Record<string, unknown>)));
});

router.post("/sessions", async (req, res): Promise<void> => {
  const parsed = CreateSessionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [session] = await db.insert(studySessionsTable).values(parsed.data).returning();
  res.status(201).json(serializeDates(session as unknown as Record<string, unknown>));
});

router.patch("/sessions/:id", async (req, res): Promise<void> => {
  const params = UpdateSessionParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateSessionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [session] = await db
    .update(studySessionsTable)
    .set(parsed.data)
    .where(eq(studySessionsTable.id, params.data.id))
    .returning();
  if (!session) {
    res.status(404).json({ error: "Session not found" });
    return;
  }
  res.json(serializeDates(session as unknown as Record<string, unknown>));
});

router.delete("/sessions/:id", async (req, res): Promise<void> => {
  const params = DeleteSessionParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  await db.delete(studySessionsTable).where(eq(studySessionsTable.id, params.data.id));
  res.sendStatus(204);
});

export default router;
