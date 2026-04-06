import { 
  useGetDashboardSummary, 
  useGetWeeklyProgress, 
  useGetStudentProfile,
  useGetWeakTopics,
  useGetStreak,
  useSendCoachMessage
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Flame, Target, BookOpen, Clock, BrainCircuit, ArrowRight, TrendingUp, AlertCircle } from "lucide-react";
import { Link } from "wouter";
import { useState } from "react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell } from "recharts";
import { format, parseISO } from "date-fns";

export default function Dashboard() {
  const { data: profile, isLoading: profileLoading } = useGetStudentProfile();
  const { data: summary, isLoading: summaryLoading } = useGetDashboardSummary();
  const { data: weekly, isLoading: weeklyLoading } = useGetWeeklyProgress();
  const { data: weakTopics, isLoading: weakTopicsLoading } = useGetWeakTopics();
  const { data: streak, isLoading: streakLoading } = useGetStreak();

  const [coachMsg, setCoachMsg] = useState("");
  const sendMsg = useSendCoachMessage();
  const [quickReply, setQuickReply] = useState<string | null>(null);

  const handleQuickCoach = (e: React.FormEvent) => {
    e.preventDefault();
    if (!coachMsg.trim()) return;
    
    sendMsg.mutate({ data: { message: coachMsg } }, {
      onSuccess: (res) => {
        setQuickReply(res.reply);
        setCoachMsg("");
      }
    });
  };

  const isLoading = profileLoading || summaryLoading || weeklyLoading || weakTopicsLoading || streakLoading;

  if (isLoading) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-32 w-full rounded-xl" />)}
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
          <Skeleton className="col-span-4 h-[400px] rounded-xl" />
          <Skeleton className="col-span-3 h-[400px] rounded-xl" />
        </div>
      </div>
    );
  }

  const progressPercent = summary ? Math.min(100, Math.round((summary.todayStudyMinutes / summary.dailyGoalMinutes) * 100)) : 0;

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            Merhaba, {profile?.name?.split(' ')[0] || 'Öğrenci'} 👋
          </h1>
          <p className="text-muted-foreground mt-1">
            {summary?.examDaysLeft ? `Sınava ${summary.examDaysLeft} gün kaldı. Hedefine adım adım yaklaşıyorsun.` : "Bugün harika bir gün, çalışmaya hazır mısın?"}
          </p>
        </div>
        {streak?.currentStreak && streak.currentStreak > 0 ? (
          <div className="flex items-center gap-2 bg-orange-100 dark:bg-orange-950/30 text-orange-600 dark:text-orange-500 px-4 py-2 rounded-full border border-orange-200 dark:border-orange-900/50 shadow-sm">
            <Flame className="h-5 w-5" />
            <span className="font-bold">{streak.currentStreak} Günlük Seri!</span>
          </div>
        ) : null}
      </div>

      {/* Stats row */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="hover-elevate transition-all border-l-4 border-l-primary">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Bugünkü Çalışma</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{summary?.todayStudyMinutes || 0} dk</div>
            <p className="text-xs text-muted-foreground mt-1">
              Hedef: {summary?.dailyGoalMinutes || 0} dk
            </p>
            <Progress value={progressPercent} className="h-2 mt-3" />
          </CardContent>
        </Card>
        
        <Card className="hover-elevate transition-all border-l-4 border-l-blue-500">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Toplam Çalışma</CardTitle>
            <History className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{Math.floor((summary?.totalStudyMinutes || 0) / 60)} sa</div>
            <p className="text-xs text-muted-foreground mt-1">
              {summary?.totalStudyMinutes || 0} dakika
            </p>
          </CardContent>
        </Card>

        <Card className="hover-elevate transition-all border-l-4 border-l-green-500">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Tamamlanan Konular</CardTitle>
            <BookOpen className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{summary?.completedTopics || 0} / {summary?.totalTopics || 0}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Toplam konuların %{summary?.totalTopics ? Math.round(((summary.completedTopics) / summary.totalTopics) * 100) : 0}'i
            </p>
          </CardContent>
        </Card>

        <Card className="hover-elevate transition-all border-l-4 border-l-purple-500">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Aktif Plan</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-xl font-bold line-clamp-1">{summary?.activePlanTitle || "Plan Yok"}</div>
            {summary?.activePlanTitle ? (
              <Button variant="link" className="px-0 h-auto text-xs mt-2" asChild>
                <Link href="/study-plan">Plana git <ArrowRight className="h-3 w-3 ml-1" /></Link>
              </Button>
            ) : (
              <Button variant="link" className="px-0 h-auto text-xs mt-2" asChild>
                <Link href="/study-plan">Plan oluştur <ArrowRight className="h-3 w-3 ml-1" /></Link>
              </Button>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-7">
        {/* Chart */}
        <Card className="col-span-4 flex flex-col shadow-sm">
          <CardHeader>
            <CardTitle>Haftalık Performans</CardTitle>
            <CardDescription>Son 7 gündeki çalışma sürelerin</CardDescription>
          </CardHeader>
          <CardContent className="flex-1 min-h-[300px]">
            {weekly && weekly.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weekly} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <XAxis 
                    dataKey="date" 
                    tickFormatter={(val) => format(parseISO(val), 'EE')} 
                    style={{ fontSize: '12px' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis 
                    style={{ fontSize: '12px' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip 
                    cursor={{ fill: 'transparent' }}
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        return (
                          <div className="bg-popover border text-popover-foreground p-3 rounded-lg shadow-md">
                            <p className="font-medium mb-1">{format(parseISO(payload[0].payload.date), 'd MMM yyyy')}</p>
                            <p className="text-sm text-primary">{payload[0].value} dakika</p>
                            <p className="text-xs text-muted-foreground">{payload[0].payload.sessionsCount} oturum</p>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Bar dataKey="minutes" radius={[4, 4, 0, 0]}>
                    {weekly.map((entry, index) => (
                      <Cell 
                        key={`cell-${index}`} 
                        fill={entry.date === format(new Date(), 'yyyy-MM-dd') ? 'hsl(var(--primary))' : 'hsl(var(--primary) / 0.3)'} 
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-muted-foreground flex-col text-sm">
                <TrendingUp className="h-8 w-8 mb-2 opacity-20" />
                <p>Henüz yeterli veri yok.</p>
                <p>Çalışmaya başlayarak grafiğini canlandır!</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Focus Areas & Coach */}
        <div className="col-span-3 space-y-6 flex flex-col">
          {/* Weak Topics */}
          <Card className="shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center gap-2">
                <Target className="h-5 w-5 text-red-500" /> Odaklanman Gerekenler
              </CardTitle>
            </CardHeader>
            <CardContent>
              {weakTopics && weakTopics.length > 0 ? (
                <div className="space-y-3">
                  {weakTopics.slice(0, 3).map((topic) => (
                    <div key={topic.id} className="flex items-center justify-between group">
                      <div className="flex items-center gap-3 overflow-hidden">
                        <div 
                          className="w-2 h-2 rounded-full shrink-0" 
                          style={{ backgroundColor: topic.subjectColor }} 
                        />
                        <div className="overflow-hidden">
                          <p className="text-sm font-medium truncate">{topic.name}</p>
                          <p className="text-xs text-muted-foreground truncate">{topic.subjectName}</p>
                        </div>
                      </div>
                      <Badge variant="outline" className="text-[10px] text-red-500 border-red-200 bg-red-50 dark:bg-red-950/20 shrink-0">
                        Zayıf
                      </Badge>
                    </div>
                  ))}
                  {weakTopics.length > 3 && (
                    <Button variant="link" className="w-full text-xs text-muted-foreground h-auto py-1" asChild>
                      <Link href="/subjects">Tümünü gör</Link>
                    </Button>
                  )}
                </div>
              ) : (
                <div className="text-sm text-muted-foreground flex items-center gap-2 py-4 justify-center bg-muted/30 rounded-lg">
                  <span className="inline-block w-2 h-2 rounded-full bg-green-500"></span>
                  Zayıf konun bulunmuyor, harika!
                </div>
              )}
            </CardContent>
          </Card>

          {/* Quick Coach */}
          <Card className="flex-1 shadow-sm border-primary/20 bg-gradient-to-b from-card to-primary/5">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center gap-2 text-primary">
                <BrainCircuit className="h-5 w-5" /> Koça Sor
              </CardTitle>
              <CardDescription>Hızlı bir motivasyon veya tavsiye al</CardDescription>
            </CardHeader>
            <CardContent>
              {quickReply ? (
                <div className="bg-background rounded-lg p-4 text-sm border shadow-sm animate-in fade-in slide-in-from-bottom-2">
                  <p className="whitespace-pre-wrap">{quickReply}</p>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="mt-3 w-full text-xs" 
                    onClick={() => setQuickReply(null)}
                  >
                    Yeni soru sor
                  </Button>
                </div>
              ) : (
                <form onSubmit={handleQuickCoach} className="space-y-3">
                  <Input
                    placeholder="Nasıl odaklanabilirim?"
                    value={coachMsg}
                    onChange={(e) => setCoachMsg(e.target.value)}
                    className="bg-background"
                  />
                  <div className="flex justify-between items-center">
                    <Button variant="link" size="sm" className="px-0 text-xs text-muted-foreground" asChild>
                      <Link href="/coach">Sohbete git</Link>
                    </Button>
                    <Button 
                      type="submit" 
                      size="sm" 
                      disabled={!coachMsg.trim() || sendMsg.isPending}
                    >
                      {sendMsg.isPending ? "Gönderiliyor..." : "Sor"}
                    </Button>
                  </div>
                </form>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

// Icon components not explicitly imported
function History(props: any) { return <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinelinejoin="round" {...props}><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/></svg> }
function Calendar(props: any) { return <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinelinejoin="round" {...props}><rect width="18" height="18" x="3" y="4" rx="2" ry="2"/><line x1="16" x2="16" y1="2" y2="6"/><line x1="8" x2="8" y1="2" y2="6"/><line x1="3" x2="21" y1="10" y2="10"/></svg> }
