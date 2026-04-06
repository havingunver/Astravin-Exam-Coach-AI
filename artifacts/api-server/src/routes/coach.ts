import { Router, type IRouter } from "express";
import { db, coachMessagesTable, studentsTable, subjectsTable, topicsTable, studySessionsTable } from "@workspace/db";
import { SendCoachMessageBody } from "@workspace/api-zod";
import { openai } from "@workspace/integrations-openai-ai-server";
import { desc } from "drizzle-orm";

const router: IRouter = Router();

function serializeDates(obj: Record<string, unknown>): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    result[k] = v instanceof Date ? v.toISOString() : v;
  }
  return result;
}

router.get("/coach/history", async (req, res): Promise<void> => {
  const messages = await db.select().from(coachMessagesTable).orderBy(coachMessagesTable.createdAt);
  res.json(messages.map(m => serializeDates(m as unknown as Record<string, unknown>)));
});

router.post("/coach/message", async (req, res): Promise<void> => {
  const parsed = SendCoachMessageBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [student] = await db.select().from(studentsTable).limit(1);
  const subjects = await db.select().from(subjectsTable);
  const topics = await db.select().from(topicsTable);
  const recentSessions = await db.select().from(studySessionsTable).orderBy(desc(studySessionsTable.createdAt)).limit(5);
  const history = await db.select().from(coachMessagesTable).orderBy(coachMessagesTable.createdAt);

  const weakTopics = topics.filter(t => t.masteryLevel <= 1 && !t.isCompleted);
  const completedTopics = topics.filter(t => t.isCompleted);

  const systemPrompt = `Sen "Sınav Koçu" adlı yapay zeka destekli bir kişisel koçsun. Türkiye'deki üniversite sınavlarına (YKS, LGS vb.) hazırlanan öğrencilere destek veriyorsun.

Öğrenci Bilgileri:
- İsim: ${student?.name ?? "Öğrenci"}
- Sınav: ${student?.examName ?? "YKS"}
${student?.examDate ? `- Sınav Tarihi: ${student.examDate}` : ""}
${student?.targetUniversity ? `- Hedef Üniversite: ${student.targetUniversity}` : ""}
${student?.targetDepartment ? `- Hedef Bölüm: ${student.targetDepartment}` : ""}
- Günlük Hedef: ${student?.dailyGoalMinutes ?? 120} dakika

Dersler: ${subjects.map(s => s.name).join(", ") || "Henüz ders eklenmemiş"}
Tamamlanan Konular: ${completedTopics.length}/${topics.length}
Zayıf Konular: ${weakTopics.slice(0, 5).map(t => t.name).join(", ") || "Yok"}
Son Çalışma Oturumları: ${recentSessions.length} oturum

Görevin:
- Öğrenciyle sıcak, motive edici ve destekleyici bir şekilde konuş
- Çalışma planı, konu eksikleri ve motivasyon konularında yardımcı ol
- Türkçe yanıt ver
- Kısa ve öz ol (3-4 cümle ideal)
- Gerektiğinde somut öneriler sun

Her yanıtının başına sentiment etiketini ekle: [MOTIVATIONAL], [ANALYTICAL], [ENCOURAGING] veya [WARNING]`;

  const chatMessages = [
    { role: "system" as const, content: systemPrompt },
    ...history.slice(-20).map(m => ({ role: m.role as "user" | "assistant", content: m.content })),
    { role: "user" as const, content: parsed.data.message },
  ];

  await db.insert(coachMessagesTable).values({ role: "user", content: parsed.data.message });

  const completion = await openai.chat.completions.create({
    model: "gpt-5.2",
    max_completion_tokens: 8192,
    messages: chatMessages,
  });

  const rawReply = completion.choices[0]?.message?.content ?? "Üzgünüm, şu an yanıt veremiyorum.";

  let sentiment = "encouraging";
  let reply = rawReply;
  if (rawReply.startsWith("[MOTIVATIONAL]")) {
    sentiment = "motivational";
    reply = rawReply.replace("[MOTIVATIONAL]", "").trim();
  } else if (rawReply.startsWith("[ANALYTICAL]")) {
    sentiment = "analytical";
    reply = rawReply.replace("[ANALYTICAL]", "").trim();
  } else if (rawReply.startsWith("[ENCOURAGING]")) {
    sentiment = "encouraging";
    reply = rawReply.replace("[ENCOURAGING]", "").trim();
  } else if (rawReply.startsWith("[WARNING]")) {
    sentiment = "warning";
    reply = rawReply.replace("[WARNING]", "").trim();
  }

  await db.insert(coachMessagesTable).values({ role: "assistant", content: reply });

  res.json({ reply, sentiment });
});

export default router;
