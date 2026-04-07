import { pgTable, text, serial, integer, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const studentsTable = pgTable("students", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  examName: text("exam_name").notNull().default("YKS"),
  examDate: text("exam_date"),
  targetUniversity: text("target_university"),
  targetDepartment: text("target_department"),
  dailyGoalMinutes: integer("daily_goal_minutes").notNull().default(120),
  onboardingCompleted: boolean("onboarding_completed").notNull().default(false),
  studentLevel: text("student_level").default("intermediate"),
  strongSubjects: text("strong_subjects"),
  weakSubjects: text("weak_subjects"),
  studyHoursAvailable: integer("study_hours_available").default(4),
  parentEmail: text("parent_email"),
  parentNotifyEnabled: boolean("parent_notify_enabled").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertStudentSchema = createInsertSchema(studentsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertStudent = z.infer<typeof insertStudentSchema>;
export type Student = typeof studentsTable.$inferSelect;
