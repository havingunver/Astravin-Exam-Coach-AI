import { Router, type IRouter } from "express";
import { db, routinesTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router: IRouter = Router();

function isValidTime(t: unknown): t is string {
  return typeof t === "string" && /^\d{2}:\d{2}$/.test(t);
}

function serializeRoutine(r: Record<string, unknown>) {
  return {
    ...r,
    createdAt: r.createdAt instanceof Date ? r.createdAt.toISOString() : r.createdAt,
  };
}

router.get("/routines", async (_req, res): Promise<void> => {
  const rows = await db.select().from(routinesTable).orderBy(routinesTable.dayOfWeek, routinesTable.startTime);
  res.json(rows.map(r => serializeRoutine(r as unknown as Record<string, unknown>)));
});

router.post("/routines", async (req, res): Promise<void> => {
  const { label, dayOfWeek, startTime, endTime, notificationEnabled, notificationMessage } = req.body ?? {};
  if (typeof label !== "string" || !label.trim()) {
    res.status(400).json({ error: "label required" }); return;
  }
  if (typeof dayOfWeek !== "number" || dayOfWeek < 0 || dayOfWeek > 6) {
    res.status(400).json({ error: "dayOfWeek must be 0-6" }); return;
  }
  if (!isValidTime(startTime) || !isValidTime(endTime)) {
    res.status(400).json({ error: "startTime/endTime must be HH:MM" }); return;
  }
  const [created] = await db.insert(routinesTable).values({
    studentId: 1, label: label.trim(), dayOfWeek, startTime, endTime,
    notificationEnabled: notificationEnabled !== false,
    notificationMessage: notificationMessage ?? null,
  }).returning();
  res.status(201).json(serializeRoutine(created as unknown as Record<string, unknown>));
});

router.patch("/routines/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  const updates: Record<string, unknown> = {};
  const { label, dayOfWeek, startTime, endTime, notificationEnabled, notificationMessage } = req.body ?? {};
  if (label !== undefined) updates.label = String(label).trim();
  if (dayOfWeek !== undefined) updates.dayOfWeek = Number(dayOfWeek);
  if (startTime !== undefined) updates.startTime = startTime;
  if (endTime !== undefined) updates.endTime = endTime;
  if (notificationEnabled !== undefined) updates.notificationEnabled = Boolean(notificationEnabled);
  if (notificationMessage !== undefined) updates.notificationMessage = notificationMessage;
  if (Object.keys(updates).length === 0) { res.status(400).json({ error: "No fields to update" }); return; }
  const [updated] = await db.update(routinesTable).set(updates).where(eq(routinesTable.id, id)).returning();
  if (!updated) { res.status(404).json({ error: "Not found" }); return; }
  res.json(serializeRoutine(updated as unknown as Record<string, unknown>));
});

router.delete("/routines/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  await db.delete(routinesTable).where(eq(routinesTable.id, id));
  res.status(204).end();
});

export default router;
