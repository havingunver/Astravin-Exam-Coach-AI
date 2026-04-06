import { pgTable, text, serial, integer, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const studyTasksTable = pgTable("study_tasks", {
  id: serial("id").primaryKey(),
  planId: integer("plan_id").notNull(),
  subjectId: integer("subject_id"),
  title: text("title").notNull(),
  description: text("description"),
  scheduledDate: text("scheduled_date").notNull(),
  durationMinutes: integer("duration_minutes").notNull().default(60),
  isCompleted: boolean("is_completed").notNull().default(false),
  completedAt: timestamp("completed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertStudyTaskSchema = createInsertSchema(studyTasksTable).omit({ id: true, createdAt: true, completedAt: true });
export type InsertStudyTask = z.infer<typeof insertStudyTaskSchema>;
export type StudyTask = typeof studyTasksTable.$inferSelect;
