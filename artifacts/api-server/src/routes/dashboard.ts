import { Router, type IRouter } from "express";
import { db, studentsTable, topicsTable, studySessionsTable, studyPlansTable, studyTasksTable } from "@workspace/db";

const router: IRouter = Router();

function getToday(): string {
  return new Date().toISOString().split("T")[0];
}

function getDateDaysAgo(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().split("T")[0];
}

router.get("/dashboard/summary", async (req, res): Promise<void> => {
  const [student] = await db.select().from(studentsTable).limit(1);
  const topics = await db.select().from(topicsTable);
  const sessions = await db.select().from(studySessionsTable);
  const plans = await db.select().from(studyPlansTable).limit(1);

  const today = getToday();
  const todaySessions = sessions.filter(s => s.studiedAt.startsWith(today));
  const todayMinutes = todaySessions.reduce((sum, s) => sum + s.durationMinutes, 0);
  const totalMinutes = sessions.reduce((sum, s) => sum + s.durationMinutes, 0);
  const completedTopics = topics.filter(t => t.isCompleted).length;
  const weakTopicsCount = topics.filter(t => t.masteryLevel <= 1 && !t.isCompleted).length;

  let examDaysLeft: number | null = null;
  if (student?.examDate) {
    const exam = new Date(student.examDate);
    const now = new Date();
    examDaysLeft = Math.ceil((exam.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  }

  const studiedDays = new Set(sessions.map(s => s.studiedAt.split("T")[0])).size;
  let currentStreak = 0;
  const checkDate = new Date();
  while (true) {
    const dateStr = checkDate.toISOString().split("T")[0];
    const hadSession = sessions.some(s => s.studiedAt.startsWith(dateStr));
    if (!hadSession) break;
    currentStreak++;
    checkDate.setDate(checkDate.getDate() - 1);
  }

  res.json({
    totalStudyMinutes: totalMinutes,
    todayStudyMinutes: todayMinutes,
    dailyGoalMinutes: student?.dailyGoalMinutes ?? 120,
    totalTopics: topics.length,
    completedTopics,
    weakTopicsCount,
    activePlanTitle: plans[0]?.title ?? null,
    examDaysLeft,
    currentStreak,
  });
});

router.get("/dashboard/weekly-progress", async (req, res): Promise<void> => {
  const sessions = await db.select().from(studySessionsTable);
  const result = [];
  for (let i = 6; i >= 0; i--) {
    const dateStr = getDateDaysAgo(i);
    const daySessions = sessions.filter(s => s.studiedAt.startsWith(dateStr));
    result.push({
      date: dateStr,
      minutes: daySessions.reduce((sum, s) => sum + s.durationMinutes, 0),
      sessionsCount: daySessions.length,
    });
  }
  res.json(result);
});

router.get("/dashboard/weak-topics", async (req, res): Promise<void> => {
  const { subjectsTable } = await import("@workspace/db");
  const topics = await db.select().from(topicsTable);
  const subjects = await db.select().from(subjectsTable);

  const weak = topics
    .filter(t => t.masteryLevel <= 1 && !t.isCompleted)
    .slice(0, 10)
    .map(t => {
      const subject = subjects.find(s => s.id === t.subjectId);
      return {
        id: t.id,
        name: t.name,
        subjectName: subject?.name ?? "Bilinmiyor",
        subjectColor: subject?.color ?? "#6366f1",
        masteryLevel: t.masteryLevel,
      };
    });

  res.json(weak);
});

router.get("/dashboard/streak", async (req, res): Promise<void> => {
  const sessions = await db.select().from(studySessionsTable);
  const studiedDates = [...new Set(sessions.map(s => s.studiedAt.split("T")[0]))].sort();

  let currentStreak = 0;
  let longestStreak = 0;
  let tempStreak = 1;

  for (let i = 1; i < studiedDates.length; i++) {
    const prev = new Date(studiedDates[i - 1]);
    const curr = new Date(studiedDates[i]);
    const diffDays = (curr.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24);
    if (diffDays === 1) {
      tempStreak++;
    } else {
      longestStreak = Math.max(longestStreak, tempStreak);
      tempStreak = 1;
    }
  }
  longestStreak = Math.max(longestStreak, tempStreak);

  const today = getToday();
  const checkDate = new Date();
  while (true) {
    const dateStr = checkDate.toISOString().split("T")[0];
    const hadSession = studiedDates.includes(dateStr);
    if (!hadSession) break;
    currentStreak++;
    checkDate.setDate(checkDate.getDate() - 1);
  }

  const weekStart = getDateDaysAgo(6);
  const studiedDaysThisWeek = studiedDates.filter(d => d >= weekStart).length;

  const lastStudyDate = studiedDates.length > 0 ? studiedDates[studiedDates.length - 1] : null;

  res.json({
    currentStreak,
    longestStreak,
    lastStudyDate,
    studiedDaysThisWeek,
  });
});

export default router;
