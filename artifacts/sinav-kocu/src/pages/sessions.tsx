import { useState } from "react";
import { 
  useListSessions, 
  useCreateSession, 
  useListSubjects,
  getListSessionsQueryKey,
  getGetDashboardSummaryQueryKey,
  getGetWeeklyProgressQueryKey
} from "@workspace/api-client-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useQueryClient } from "@tanstack/react-query";
import { History, Calendar, Brain, Smile, Frown, Meh, Star } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { format, parseISO } from "date-fns";
import { tr } from "date-fns/locale";
import { PomodoroTimer } from "@/components/pomodoro-timer";

const MOODS = [
  { value: "great", label: "Harika", icon: Star, color: "text-yellow-500" },
  { value: "good", label: "İyi", icon: Smile, color: "text-green-500" },
  { value: "okay", label: "Orta", icon: Meh, color: "text-blue-500" },
  { value: "bad", label: "Kötü", icon: Frown, color: "text-red-500" },
];

export default function Sessions() {
  const { data: sessions, isLoading: sessionsLoading } = useListSessions();
  const { data: subjects, isLoading: subjectsLoading } = useListSubjects();
  
  const [subjectId, setSubjectId] = useState<string>("none");
  const [topicId, setTopicId] = useState<string>("none");
  const [duration, setDuration] = useState("60");
  const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [notes, setNotes] = useState("");
  const [mood, setMood] = useState<string>("good");

  const queryClient = useQueryClient();
  const createSession = useCreateSession();

  const handleCreateSession = (e: React.FormEvent) => {
    e.preventDefault();
    const dur = parseInt(duration);
    if (!dur || dur <= 0) return;

    createSession.mutate(
      { 
        data: {
          subjectId: subjectId === "none" ? null : parseInt(subjectId),
          topicId: topicId === "none" ? null : parseInt(topicId),
          durationMinutes: dur,
          notes: notes.trim() || null,
          mood: mood,
          studiedAt: new Date(date).toISOString()
        }
      },
      {
        onSuccess: () => {
          setDuration("60");
          setNotes("");
          setMood("good");
          queryClient.invalidateQueries({ queryKey: getListSessionsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetDashboardSummaryQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetWeeklyProgressQueryKey() });
        }
      }
    );
  };

  const handlePomodoroComplete = (minutes: number) => {
    setDuration(String(minutes));
  };

  const selectedSubject = subjects?.find(s => s.id.toString() === subjectId);

  if (sessionsLoading || subjectsLoading) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold tracking-tight">Çalışma Oturumları</h1>
        <div className="grid md:grid-cols-3 gap-6">
          <Skeleton className="col-span-1 h-[400px] rounded-xl" />
          <Skeleton className="col-span-2 h-[400px] rounded-xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Çalışma Oturumları</h1>
        <p className="text-muted-foreground">Çalışmalarını kaydet, tutarlılığını takip et.</p>
      </div>

      <div className="grid md:grid-cols-3 gap-6 items-start">
        {/* Left column: Pomodoro + Log Form */}
        <div className="md:col-span-1 space-y-4">
          <PomodoroTimer onSessionComplete={handlePomodoroComplete} />

          <Card className="shadow-sm border-primary/20">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Oturum Kaydet</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreateSession} className="space-y-4">
                <div className="space-y-2">
                  <Label>Tarih</Label>
                  <Input type="date" value={date} onChange={e => setDate(e.target.value)} required />
                </div>
                
                <div className="space-y-2">
                  <Label>Süre (Dakika)</Label>
                  <Input type="number" value={duration} onChange={e => setDuration(e.target.value)} min="1" required />
                </div>

                <div className="space-y-2">
                  <Label>Ders</Label>
                  <Select value={subjectId} onValueChange={(v) => { setSubjectId(v); setTopicId("none"); }}>
                    <SelectTrigger>
                      <SelectValue placeholder="Genel Çalışma" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Genel Çalışma</SelectItem>
                      {subjects?.map(s => (
                        <SelectItem key={s.id} value={s.id.toString()}>{s.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {selectedSubject && selectedSubject.topics.length > 0 && (
                  <div className="space-y-2">
                    <Label>Konu (İsteğe Bağlı)</Label>
                    <Select value={topicId} onValueChange={setTopicId}>
                      <SelectTrigger>
                        <SelectValue placeholder="Konu seç" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Herhangi Bir Konu</SelectItem>
                        {selectedSubject.topics.map(t => (
                          <SelectItem key={t.id} value={t.id.toString()}>{t.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                <div className="space-y-2">
                  <Label>Nasıl geçti?</Label>
                  <div className="grid grid-cols-4 gap-2">
                    {MOODS.map(m => (
                      <button
                        key={m.value}
                        type="button"
                        onClick={() => setMood(m.value)}
                        className={`flex flex-col items-center justify-center p-2 rounded-md border transition-all ${
                          mood === m.value 
                            ? 'border-primary bg-primary/10' 
                            : 'border-border hover:bg-muted'
                        }`}
                      >
                        <m.icon className={`h-6 w-6 mb-1 ${m.color}`} />
                        <span className="text-[10px]">{m.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Notlar (İsteğe Bağlı)</Label>
                  <Textarea 
                    placeholder="Ne öğrendin? Ne zordu?" 
                    value={notes}
                    onChange={e => setNotes(e.target.value)}
                    className="resize-none h-20"
                  />
                </div>

                <Button type="submit" className="w-full" disabled={createSession.isPending}>
                  {createSession.isPending ? "Kaydediliyor..." : "Oturumu Kaydet"}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>

        {/* History List */}
        <Card className="md:col-span-2 shadow-sm">
          <CardHeader>
            <CardTitle>Son Oturumlar</CardTitle>
          </CardHeader>
          <CardContent>
            {sessions && sessions.length > 0 ? (
              <div className="space-y-4">
                {sessions.map(session => {
                  const subject = subjects?.find(s => s.id === session.subjectId);
                  const topic = subject?.topics.find(t => t.id === session.topicId);
                  const moodObj = MOODS.find(m => m.value === session.mood);
                  const MoodIcon = moodObj?.icon || Brain;

                  return (
                    <div key={session.id} className="flex gap-4 p-4 rounded-xl border bg-card hover:bg-muted/20 transition-colors">
                      <div className="flex flex-col items-center justify-center shrink-0 w-12 h-12 rounded-full bg-primary/10 text-primary">
                        <span className="text-sm font-bold">{session.durationMinutes}</span>
                        <span className="text-[9px] uppercase font-semibold">dk</span>
                      </div>
                      
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <h4 className="font-medium text-base flex items-center gap-2">
                            {subject ? subject.name : "Genel Çalışma"}
                            {subject && <div className="w-2 h-2 rounded-full" style={{ backgroundColor: subject.color }} />}
                          </h4>
                          <div className="text-xs text-muted-foreground flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            {format(parseISO(session.studiedAt), 'd MMM yyyy', { locale: tr })}
                          </div>
                        </div>
                        
                        {topic && (
                          <p className="text-sm text-muted-foreground mt-0.5">
                            Konu: {topic.name}
                          </p>
                        )}
                        
                        {session.notes && (
                          <p className="text-sm mt-2 text-foreground/80 italic border-l-2 pl-2 border-primary/30">
                            "{session.notes}"
                          </p>
                        )}
                      </div>

                      {moodObj && (
                        <div className="shrink-0 flex items-start">
                          <MoodIcon className={`h-5 w-5 opacity-80 ${moodObj.color}`} />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-12 text-muted-foreground flex flex-col items-center">
                <History className="h-12 w-12 opacity-20 mb-4" />
                <p>Henüz oturum kaydedilmedi.</p>
                <p className="text-sm mt-1">Sol taraftaki formu kullanarak ilk oturumunu kaydet!</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
