import { Router, type IRouter } from "express";
import { db, studentsTable, studySessionsTable, topicsTable, subjectsTable, coachMessagesTable } from "@workspace/db";
import { desc, gte } from "drizzle-orm";
import { openai } from "@workspace/integrations-openai-ai-server";

const router: IRouter = Router();

router.get("/parent-report", async (_req, res): Promise<void> => {
  const [student] = await db.select().from(studentsTable).limit(1);
  if (!student) { res.status(404).json({ error: "No student" }); return; }

  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  const [sessions, topics, subjects, recentMsgs] = await Promise.all([
    db.select().from(studySessionsTable).where(gte(studySessionsTable.studiedAt, sevenDaysAgo)).orderBy(desc(studySessionsTable.studiedAt)),
    db.select().from(topicsTable),
    db.select().from(subjectsTable),
    db.select().from(coachMessagesTable).orderBy(desc(coachMessagesTable.createdAt)).limit(20),
  ]);

  const totalMinutes = sessions.reduce((sum, s) => sum + s.durationMinutes, 0);
  const completedTopics = topics.filter(t => t.isCompleted);
  const weakTopics = topics.filter(t => t.masteryLevel <= 1 && !t.isCompleted);

  const sessionsBySubject: Record<string, number> = {};
  for (const s of sessions) {
    const sub = subjects.find(sub => sub.id === s.subjectId);
    const name = sub?.name ?? "Genel";
    sessionsBySubject[name] = (sessionsBySubject[name] ?? 0) + s.durationMinutes;
  }

  const moodCounts: Record<string, number> = {};
  for (const s of sessions) {
    if (s.mood) moodCounts[s.mood] = (moodCounts[s.mood] ?? 0) + 1;
  }

  const prompt = `Sen bir yapay zeka eğitim koçusun. Aşağıdaki verilere göre öğrencinin velisine Türkçe, sıcak ve profesyonel bir haftalık ilerleme raporu hazırla. Markdown formatında yaz.

Öğrenci: ${student.name}
Sınav: ${student.examName}${student.examDate ? ` (Tarih: ${student.examDate})` : ""}
Hedef: ${student.targetUniversity ?? "Belirtilmemiş"} / ${student.targetDepartment ?? ""}

Haftalık Veriler:
- Toplam Çalışma Süresi: ${totalMinutes} dakika (${Math.round(totalMinutes / 60 * 10) / 10} saat)
- Bu Hafta Tamamlanan Konular: ${completedTopics.length} / ${topics.length}
- Zayıf Konular: ${weakTopics.map(t => t.name).join(", ") || "Yok"}
- Derse Göre Çalışma (dk): ${Object.entries(sessionsBySubject).map(([k, v]) => `${k}: ${v}`).join(", ") || "Veri yok"}
- Ruh Hali Dağılımı: ${Object.entries(moodCounts).map(([k, v]) => `${k}: ${v} oturum`).join(", ") || "Veri yok"}
- Günlük Hedef: ${student.dailyGoalMinutes} dk

Raporu şu bölümler içerecek şekilde yaz:
1. Özet (1-2 cümle)
2. Bu Haftanın Başarıları
3. Gelişim Alanları (eleştirici değil, destekleyici ton)
4. Gelecek Hafta İçin Öneriler
5. Veli İçin Not (sıcak, teşvik edici)`;

  const completion = await openai.chat.completions.create({
    model: "gpt-5.2",
    max_completion_tokens: 2048,
    messages: [{ role: "user", content: prompt }],
  });

  const reportMarkdown = completion.choices[0]?.message?.content ?? "Rapor oluşturulamadı.";

  res.json({
    studentName: student.name,
    parentEmail: student.parentEmail,
    generatedAt: new Date().toISOString(),
    weeklyStats: {
      totalMinutes,
      sessionCount: sessions.length,
      completedTopicsCount: completedTopics.length,
      totalTopicsCount: topics.length,
      weakTopicsCount: weakTopics.length,
      sessionsBySubject,
    },
    reportMarkdown,
  });
});

export default router;
