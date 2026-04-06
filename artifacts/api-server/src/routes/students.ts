import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, studentsTable } from "@workspace/db";
import {
  UpdateStudentProfileBody,
  GetStudentProfileResponse,
  UpdateStudentProfileResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

function serializeStudent(student: Record<string, unknown>) {
  return {
    ...student,
    createdAt: student.createdAt instanceof Date ? student.createdAt.toISOString() : student.createdAt,
    updatedAt: student.updatedAt instanceof Date ? student.updatedAt.toISOString() : student.updatedAt,
  };
}

async function ensureStudent() {
  const [student] = await db.select().from(studentsTable).limit(1);
  if (!student) {
    const [created] = await db
      .insert(studentsTable)
      .values({ name: "Öğrenci", examName: "YKS", dailyGoalMinutes: 120 })
      .returning();
    return created;
  }
  return student;
}

router.get("/students/me", async (req, res): Promise<void> => {
  const student = await ensureStudent();
  res.json(GetStudentProfileResponse.parse(serializeStudent(student as unknown as Record<string, unknown>)));
});

router.patch("/students/me", async (req, res): Promise<void> => {
  const parsed = UpdateStudentProfileBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const student = await ensureStudent();
  const [updated] = await db
    .update(studentsTable)
    .set(parsed.data)
    .where(eq(studentsTable.id, student.id))
    .returning();

  res.json(UpdateStudentProfileResponse.parse(serializeStudent(updated as unknown as Record<string, unknown>)));
});

export default router;
