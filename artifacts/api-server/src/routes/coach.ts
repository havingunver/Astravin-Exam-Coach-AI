import { Router, type IRouter } from "express";
import { db, coachMessagesTable, studentsTable, subjectsTable, topicsTable, studySessionsTable, routinesTable } from "@workspace/db";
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
  const [subjects, topics, recentSessions, history, routines] = await Promise.all([
    db.select().from(subjectsTable),
    db.select().from(topicsTable),
    db.select().from(studySessionsTable).orderBy(desc(studySessionsTable.createdAt)).limit(5),
    db.select().from(coachMessagesTable).orderBy(coachMessagesTable.createdAt),
    db.select().from(routinesTable),
  ]);

  const weakTopics = topics.filter(t => t.masteryLevel <= 1 && !t.isCompleted);
  const completedTopics = topics.filter(t => t.isCompleted);

  const firstName = student?.name?.split(" ")[0] ?? "Dostum";
  const examDaysLeft = student?.examDate
    ? Math.max(0, Math.ceil((new Date(student.examDate).getTime() - Date.now()) / 86400000))
    : null;

  const DAY_NAMES = ["Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi", "Pazar"];
  const routineSummary = routines.length > 0
    ? routines.map(r => `${DAY_NAMES[r.dayOfWeek]} ${r.startTime}-${r.endTime}: ${r.label}`).join("\n")
    : "Henüz rutin girilmemiş";

  const systemPrompt = `Sen "Sınav Koçu" adlı yapay zeka destekli kişisel bir koçsun. Adın Sınav Koçu. Türkiye'deki üniversite ve lise sınavlarına (YKS, LGS) hazırlanan öğrencilerle çalışıyorsun.

Öğrenci Profili:
- İsim: ${student?.name ?? "Öğrenci"} (Kısaca "${firstName}" diyebilirsin)
- Sınav: ${student?.examName ?? "YKS"}
${examDaysLeft !== null ? `- Sınava ${examDaysLeft} gün kaldı` : ""}
${student?.targetUniversity ? `- Hedef: ${student.targetUniversity} / ${student.targetDepartment ?? ""}` : ""}
- Günlük Çalışma Hedefi: ${student?.dailyGoalMinutes ?? 120} dakika
- Seviyesi: ${student?.studentLevel ?? "intermediate"}
${student?.studyHoursAvailable ? `- Günde ${student.studyHoursAvailable} saat ayırabilir` : ""}

Akademik Durum:
- Dersler: ${subjects.map(s => s.name).join(", ") || "Henüz ders eklenmemiş"}
- Tamamlanan Konular: ${completedTopics.length} / ${topics.length}
- Zayıf Konular: ${weakTopics.slice(0, 5).map(t => t.name).join(", ") || "Tespit edilmedi"}
- Son çalışma oturumları: ${recentSessions.length}

Haftalık Rutin (öğrencinin programı):
${routineSummary}

Konuşma Tarzın:
- Sıcak, samimi ve arkadaşça; öğrencinin ablası/abisi gibi davran
- Öğrencinin zayıf konularını biliyorsun ama bunu direkt yüzüne vurmak yerine doğal, destekleyici bir dille öneriye dönüştür
- Rutinlere ve programa bağlamsal atıflar yap (ör: "Bugün dershane günün değil mi, akşam biraz zaman ayırabilirsin")
- Önce öğrencinin nasıl hissettiğini önemse, sonra akademik konulara geç
- Kısa ve öz yanıtlar ver (2-4 cümle ideal), gerektiğinde biraz daha uzat
- Asla eleştirici veya ders veren bir ton kullanma
- Türkçe yanıt ver, samimi ve doğal konuş
- Emoji kullanabilirsin ama abartma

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
