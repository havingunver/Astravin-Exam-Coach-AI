import {
  useGetDashboardSummary,
  useGetWeeklyProgress,
  useGetStudentProfile,
  useGetWeakTopics,
  useGetStreak,
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Flame, Target, BookOpen, Clock, ArrowRight, TrendingUp, Star } from "lucide-react";
import { Link } from "wouter";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell } from "recharts";
import { format, parseISO } from "date-fns";
import { tr } from "date-fns/locale";
import { Kozmoz } from "@/components/kozmoz";
import { useState, useEffect } from "react";

const BASE = import.meta.env.BASE_URL?.replace(/\/$/, "") || "";

const DAILY_MOTIVATIONS = [
  "Bugün küçük adımlar at, yarın büyük başarılara ulaş! Seninle gurur duyuyorum. 💜",
  "Her çalıştığın dakika seni hayallerine bir adım daha yaklaştırıyor! ✨",
  "Zorluklar seni daha güçlü yapar. Bugün de harika gidecek! 🚀",
  "Başarı bir yolculuktur — ve sen bu yolda tam da olman gereken yerdesin! 🌟",
  "Odaklan, inan, başar! Kozmoz her zaman seninle! 🦉",
  "Bugün bir konu bile tamamlasan, yarın çok daha yakın olacaksın! 💫",
  "Sınav geri sayımı devam ediyor — ama sen de hazırlanmaya devam ediyorsun! 🎯",
];

function getMotivation() {
  const day = new Date().getDay();
  return DAILY_MOTIVATIONS[day % DAILY_MOTIVATIONS.length];
}

function SuccessPath({ progressPercent, examDaysLeft }: { progressPercent: number; examDaysLeft: number | null }) {
  const steps = 10;
  const filledSteps = Math.round((progressPercent / 100) * steps);

  return (
    <Card className="shadow-sm overflow-hidden" style={{ background: "linear-gradient(135deg, hsl(275 100% 25% / 0.06), hsl(51 100% 50% / 0.05))", border: "1px solid hsl(275 100% 25% / 0.15)" }}>
      <CardContent className="pt-6 pb-5 px-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-bold text-lg" style={{ color: "hsl(var(--primary))" }}>Başarı Yolculuğun</h3>
            <p className="text-sm text-muted-foreground mt-0.5">
              Hedefe <strong style={{ color: "hsl(var(--accent))" }}>%{progressPercent}</strong> yaklaştın!
              {examDaysLeft !== null && ` · ${examDaysLeft} gün kaldı`}
            </p>
          </div>
          <div className="star-glow">
            <Star className="h-8 w-8" fill="#FFD700" color="#FFD700" />
          </div>
        </div>

        {/* Path visualization */}
        <div className="relative mt-4">
          <div className="flex items-center gap-1.5">
            {Array.from({ length: steps }).map((_, i) => (
              <div key={i} className="flex-1 flex flex-col items-center gap-1">
                <div
                  className="w-full h-3 rounded-full transition-all duration-500"
                  style={{
                    background: i < filledSteps
                      ? "linear-gradient(90deg, hsl(275 100% 35%), hsl(275 80% 55%))"
                      : "hsl(var(--muted))",
                    boxShadow: i === filledSteps - 1 ? "0 0 8px hsl(275 100% 50%)" : undefined,
                  }}
                />
                {i === filledSteps - 1 && (
                  <div className="text-xs" style={{ color: "hsl(var(--primary))" }}>📍</div>
                )}
              </div>
            ))}
            <div className="shrink-0 ml-1">
              <Star className="h-6 w-6 star-glow" fill="#FFD700" color="#FFD700" />
            </div>
          </div>
          <div className="flex justify-between mt-2 text-[10px] text-muted-foreground">
            <span>Başlangıç</span>
            <span>Hedef ✦</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function Dashboard() {
  const { data: profile, isLoading: profileLoading } = useGetStudentProfile();
  const { data: summary, isLoading: summaryLoading } = useGetDashboardSummary();
  const { data: weekly, isLoading: weeklyLoading } = useGetWeeklyProgress();
  const { data: weakTopics, isLoading: weakTopicsLoading } = useGetWeakTopics();
  const { data: streak, isLoading: streakLoading } = useGetStreak();

  const isLoading = profileLoading || summaryLoading || weeklyLoading || weakTopicsLoading || streakLoading;

  const topicProgressPercent = summary?.totalTopics
    ? Math.min(100, Math.round(((summary.completedTopics ?? 0) / summary.totalTopics) * 100))
    : 0;

  const dailyProgressPercent = summary
    ? Math.min(100, Math.round((summary.todayStudyMinutes / summary.dailyGoalMinutes) * 100))
    : 0;

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-28 rounded-2xl" />
        <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-28 rounded-2xl" />)}
        </div>
        <Skeleton className="h-52 rounded-2xl" />
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
          <Skeleton className="col-span-4 h-72 rounded-2xl" />
          <Skeleton className="col-span-3 h-72 rounded-2xl" />
        </div>
      </div>
    );
  }

  const firstName = profile?.name?.split(" ")[0] || "Kahraman";

  return (
    <div className="space-y-6 animate-in fade-in duration-500">

      {/* ── Kozmoz Motivation Banner ── */}
      <div className="rounded-2xl p-5 flex items-center gap-4 shadow-sm"
        style={{ background: "linear-gradient(135deg, hsl(275 100% 25%), hsl(275 80% 35%))" }}>
        <div className="shrink-0">
          <Kozmoz expression="happy" size={72} animate={true} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-xl font-bold" style={{ color: "hsl(51 100% 50%)" }}>
              Selam, {firstName}! 🌟
            </h1>
            {streak?.currentStreak && streak.currentStreak > 0 ? (
              <div className="flex items-center gap-1.5 px-3 py-1 rounded-full pulse-gold"
                style={{ background: "hsl(51 100% 50%)", color: "hsl(275 100% 15%)" }}>
                <Flame className="h-3.5 w-3.5" />
                <span className="text-xs font-bold">{streak.currentStreak} Günlük Seri!</span>
              </div>
            ) : null}
          </div>
          <p className="text-sm mt-1.5 leading-snug" style={{ color: "hsl(60 100% 95% / 0.85)" }}>
            {getMotivation()}
          </p>
        </div>
      </div>

      {/* ── Stats ── */}
      <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
        <Card className="hover-elevate rounded-2xl border-0 shadow-sm" style={{ background: "hsl(275 100% 25% / 0.08)" }}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 pt-4 px-4">
            <CardTitle className="text-xs font-semibold text-muted-foreground">Bugün</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <div className="text-2xl font-bold" style={{ color: "hsl(var(--primary))" }}>{summary?.todayStudyMinutes || 0} dk</div>
            <p className="text-xs text-muted-foreground mt-0.5">Hedef: {summary?.dailyGoalMinutes || 0} dk</p>
            <Progress value={dailyProgressPercent} className="h-1.5 mt-2" />
          </CardContent>
        </Card>

        <Card className="hover-elevate rounded-2xl border-0 shadow-sm" style={{ background: "hsl(51 100% 50% / 0.08)" }}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 pt-4 px-4">
            <CardTitle className="text-xs font-semibold text-muted-foreground">Toplam</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <div className="text-2xl font-bold" style={{ color: "hsl(51 80% 40%)" }}>{Math.floor((summary?.totalStudyMinutes || 0) / 60)} sa</div>
            <p className="text-xs text-muted-foreground mt-0.5">{summary?.totalStudyMinutes || 0} dakika</p>
          </CardContent>
        </Card>

        <Card className="hover-elevate rounded-2xl border-0 shadow-sm" style={{ background: "hsl(275 60% 55% / 0.08)" }}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 pt-4 px-4">
            <CardTitle className="text-xs font-semibold text-muted-foreground">Konular</CardTitle>
            <BookOpen className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <div className="text-2xl font-bold" style={{ color: "hsl(275 60% 45%)" }}>{summary?.completedTopics || 0}/{summary?.totalTopics || 0}</div>
            <p className="text-xs text-muted-foreground mt-0.5">%{topicProgressPercent} tamamlandı</p>
          </CardContent>
        </Card>

        <Card className="hover-elevate rounded-2xl border-0 shadow-sm" style={{ background: "hsl(275 100% 25% / 0.06)" }}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 pt-4 px-4">
            <CardTitle className="text-xs font-semibold text-muted-foreground">Aktif Plan</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <div className="text-base font-bold leading-tight line-clamp-1" style={{ color: "hsl(var(--primary))" }}>
              {summary?.activePlanTitle || "Plan Yok"}
            </div>
            <Button variant="link" className="px-0 h-auto text-xs mt-1 font-medium" asChild
              style={{ color: "hsl(var(--primary))" }}>
              <Link href="/study-plan">Plana git <ArrowRight className="h-3 w-3 ml-0.5" /></Link>
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* ── Success Path ── */}
      <SuccessPath progressPercent={topicProgressPercent} examDaysLeft={summary?.examDaysLeft ?? null} />

      {/* ── Chart + Weak Topics ── */}
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-7">
        <Card className="col-span-4 flex flex-col shadow-sm rounded-2xl">
          <CardHeader>
            <CardTitle className="font-semibold">Haftalık Performans</CardTitle>
            <CardDescription>Son 7 gündeki çalışma sürelerin</CardDescription>
          </CardHeader>
          <CardContent className="flex-1 min-h-[220px]">
            {weekly && weekly.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%" minHeight={200}>
                <BarChart data={weekly} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <XAxis dataKey="date" tickFormatter={(val) => format(parseISO(val), 'EEE', { locale: tr })}
                    style={{ fontSize: '11px', fontFamily: 'Poppins' }} axisLine={false} tickLine={false} />
                  <YAxis style={{ fontSize: '11px', fontFamily: 'Poppins' }} axisLine={false} tickLine={false} />
                  <Tooltip cursor={{ fill: 'hsl(275 100% 25% / 0.05)', radius: 8 }}
                    content={({ active, payload }) => {
                      if (active && payload?.length) {
                        return (
                          <div className="bg-popover border text-popover-foreground p-3 rounded-xl shadow-md text-sm">
                            <p className="font-semibold mb-1">{format(parseISO(payload[0].payload.date), 'd MMM', { locale: tr })}</p>
                            <p style={{ color: "hsl(var(--primary))" }}>{payload[0].value} dakika</p>
                          </div>
                        );
                      }
                      return null;
                    }} />
                  <Bar dataKey="minutes" radius={[8, 8, 0, 0]}>
                    {weekly.map((entry, i) => (
                      <Cell key={i}
                        fill={entry.date === format(new Date(), 'yyyy-MM-dd') ? 'hsl(var(--primary))' : 'hsl(275 100% 25% / 0.25)'}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center flex-col gap-2 text-muted-foreground text-sm">
                <Kozmoz expression="thinking" size={60} animate={false} />
                <p className="font-medium">Henüz yeterli veri yok.</p>
                <p className="text-xs">Çalışmaya başlayarak grafiğini canlandır!</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="col-span-3 shadow-sm rounded-2xl">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Target className="h-4 w-4" style={{ color: "hsl(0 72% 51%)" }} />
              Odaklanman Gerekenler
            </CardTitle>
          </CardHeader>
          <CardContent>
            {weakTopics && weakTopics.length > 0 ? (
              <div className="space-y-3">
                {weakTopics.slice(0, 4).map((topic) => (
                  <div key={topic.id} className="flex items-center justify-between group p-2.5 rounded-xl hover:bg-muted/40 transition-colors">
                    <div className="flex items-center gap-3 overflow-hidden">
                      <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: topic.subjectColor }} />
                      <div className="overflow-hidden">
                        <p className="text-sm font-medium truncate">{topic.name}</p>
                        <p className="text-xs text-muted-foreground truncate">{topic.subjectName}</p>
                      </div>
                    </div>
                    <Badge variant="outline" className="text-[10px] shrink-0"
                      style={{ color: "hsl(0 72% 51%)", borderColor: "hsl(0 72% 51% / 0.3)", background: "hsl(0 72% 51% / 0.05)" }}>
                      Zayıf
                    </Badge>
                  </div>
                ))}
                {weakTopics.length > 4 && (
                  <Button variant="link" className="w-full text-xs h-auto py-1 font-medium" asChild>
                    <Link href="/subjects">Tümünü gör</Link>
                  </Button>
                )}
              </div>
            ) : (
              <div className="text-sm text-muted-foreground flex flex-col items-center gap-3 py-6">
                <Kozmoz expression="celebrating" size={64} animate={false} />
                <p className="font-medium text-center">Zayıf konun yok, harikasın! 🎉</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
