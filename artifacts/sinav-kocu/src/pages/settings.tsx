import { useState, useEffect } from "react";
import {
  useGetStudentProfile,
  useUpdateStudentProfile,
  getGetStudentProfileQueryKey,
} from "@workspace/api-client-react";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Settings as SettingsIcon, User, Target, Clock, Calendar, Plus, Trash2,
  Bell, Mail, FileText, Download, Loader2, Users
} from "lucide-react";

const BASE = import.meta.env.BASE_URL?.replace(/\/$/, "") || "";
const DAY_NAMES = ["Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi", "Pazar"];

interface Routine {
  id: number;
  label: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  notificationEnabled: boolean;
  notificationMessage: string | null;
}

interface ParentReport {
  studentName: string;
  generatedAt: string;
  weeklyStats: Record<string, unknown>;
  reportMarkdown: string;
}

export default function Settings() {
  const { data: profile, isLoading } = useGetStudentProfile();
  const updateProfile = useUpdateStudentProfile();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [formData, setFormData] = useState({
    name: "",
    examName: "",
    examDate: "",
    targetUniversity: "",
    targetDepartment: "",
    dailyGoalMinutes: "120",
    parentEmail: "",
    parentNotifyEnabled: false,
  });

  // Routines state
  const [routines, setRoutines] = useState<Routine[]>([]);
  const [routinesLoading, setRoutinesLoading] = useState(true);
  const [newRoutine, setNewRoutine] = useState({
    label: "",
    dayOfWeek: 0,
    startTime: "09:00",
    endTime: "11:00",
    notificationEnabled: true,
  });

  // Parent report state
  const [report, setReport] = useState<ParentReport | null>(null);
  const [reportLoading, setReportLoading] = useState(false);

  useEffect(() => {
    if (profile) {
      setFormData({
        name: profile.name || "",
        examName: profile.examName || "",
        examDate: profile.examDate ? profile.examDate.substring(0, 10) : "",
        targetUniversity: profile.targetUniversity || "",
        targetDepartment: profile.targetDepartment || "",
        dailyGoalMinutes: profile.dailyGoalMinutes.toString(),
        parentEmail: (profile as Record<string, unknown>).parentEmail as string ?? "",
        parentNotifyEnabled: Boolean((profile as Record<string, unknown>).parentNotifyEnabled),
      });
    }
  }, [profile]);

  useEffect(() => {
    fetch(`${BASE}/api/routines`)
      .then(r => r.json())
      .then(setRoutines)
      .catch(() => {})
      .finally(() => setRoutinesLoading(false));
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({ ...prev, [name]: type === "checkbox" ? checked : value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile.mutate(
      {
        data: {
          name: formData.name,
          examName: formData.examName,
          examDate: formData.examDate || null,
          targetUniversity: formData.targetUniversity || null,
          targetDepartment: formData.targetDepartment || null,
          dailyGoalMinutes: parseInt(formData.dailyGoalMinutes) || 120,
        },
      },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetStudentProfileQueryKey() });
          toast({ title: "Profil güncellendi", description: "Değişiklikler kaydedildi." });
        },
      }
    );
  };

  const addRoutine = async () => {
    if (!newRoutine.label.trim()) return;
    const res = await fetch(`${BASE}/api/routines`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newRoutine),
    });
    if (res.ok) {
      const created = await res.json();
      setRoutines(prev => [...prev, created].sort((a, b) => a.dayOfWeek - b.dayOfWeek || a.startTime.localeCompare(b.startTime)));
      setNewRoutine({ label: "", dayOfWeek: 0, startTime: "09:00", endTime: "11:00", notificationEnabled: true });
      toast({ title: "Rutin eklendi" });
    }
  };

  const deleteRoutine = async (id: number) => {
    await fetch(`${BASE}/api/routines/${id}`, { method: "DELETE" });
    setRoutines(prev => prev.filter(r => r.id !== id));
  };

  const toggleRoutineNotification = async (r: Routine) => {
    const res = await fetch(`${BASE}/api/routines/${r.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ notificationEnabled: !r.notificationEnabled }),
    });
    if (res.ok) {
      const updated = await res.json();
      setRoutines(prev => prev.map(x => x.id === r.id ? updated : x));
    }
  };

  const generateReport = async () => {
    setReportLoading(true);
    try {
      const res = await fetch(`${BASE}/api/parent-report`);
      if (res.ok) {
        const data = await res.json();
        setReport(data);
      }
    } finally {
      setReportLoading(false);
    }
  };

  const downloadReport = () => {
    if (!report) return;
    const content = `# ${report.studentName} - Haftalık İlerleme Raporu\n\nOluşturulma: ${new Date(report.generatedAt).toLocaleString("tr-TR")}\n\n${report.reportMarkdown}`;
    const blob = new Blob([content], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `rapor-${new Date().toISOString().substring(0, 10)}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const emailReport = () => {
    if (!report || !formData.parentEmail) return;
    const subject = encodeURIComponent(`${report.studentName} - Haftalık Çalışma Raporu`);
    const body = encodeURIComponent(report.reportMarkdown.substring(0, 1000) + "\n\n[Tam raporu uygulamadan indirin]");
    window.open(`mailto:${formData.parentEmail}?subject=${subject}&body=${body}`);
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold tracking-tight">Ayarlar</h1>
        <Skeleton className="h-[400px] max-w-2xl rounded-xl" />
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500 max-w-2xl">
      <div>
        <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
          <SettingsIcon className="h-8 w-8 text-primary" /> Profil & Ayarlar
        </h1>
        <p className="text-muted-foreground mt-1">Sınav hedeflerini ve kişisel bilgilerini yönet.</p>
      </div>

      {/* --- Profile Card --- */}
      <Card className="shadow-sm border-primary/10">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="h-4 w-4 text-primary" /> Kişisel Bilgiler
          </CardTitle>
          <CardDescription>AI koçun bu bilgileri kullanarak seni daha iyi tanır.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="name">Ad Soyad</Label>
                <Input id="name" name="name" value={formData.name} onChange={handleChange} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="examName">Sınav Türü</Label>
                <Input id="examName" name="examName" value={formData.examName} onChange={handleChange} placeholder="YKS, LGS..." required />
              </div>
            </div>

            <div className="flex items-center gap-2 font-semibold text-primary border-b pb-2">
              <Target className="h-4 w-4" /> Hedefler
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="targetUniversity">Hedef Üniversite</Label>
                <Input id="targetUniversity" name="targetUniversity" value={formData.targetUniversity} onChange={handleChange} placeholder="ör. Boğaziçi Üniversitesi" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="targetDepartment">Hedef Bölüm</Label>
                <Input id="targetDepartment" name="targetDepartment" value={formData.targetDepartment} onChange={handleChange} placeholder="ör. Bilgisayar Mühendisliği" />
              </div>
            </div>

            <div className="flex items-center gap-2 font-semibold text-primary border-b pb-2">
              <Clock className="h-4 w-4" /> Planlama
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="examDate">Sınav Tarihi</Label>
                <Input id="examDate" type="date" name="examDate" value={formData.examDate} onChange={handleChange} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="dailyGoalMinutes">Günlük Hedef (Dakika)</Label>
                <Input id="dailyGoalMinutes" type="number" name="dailyGoalMinutes" value={formData.dailyGoalMinutes} onChange={handleChange} min="10" required />
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <Button type="submit" size="lg" disabled={updateProfile.isPending}>
                {updateProfile.isPending ? "Kaydediliyor..." : "Değişiklikleri Kaydet"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* --- Daily Routines Card --- */}
      <Card className="shadow-sm border-primary/10">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-primary" /> Günlük Rutin
          </CardTitle>
          <CardDescription>
            Dershane çıkışı, okul saatleri gibi rutinlerini ekle. AI koçun programına göre bağlamsal önerilerde bulunacak.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {routinesLoading ? (
            <Skeleton className="h-20 rounded-xl" />
          ) : (
            <>
              {routines.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-3 border border-dashed rounded-xl">
                  Henüz rutin eklenmedi. Dershane, okul veya diğer aktivitelerini ekle.
                </p>
              )}
              <div className="space-y-2">
                {routines.map(r => (
                  <div key={r.id} className="flex items-center justify-between p-3 rounded-xl border bg-card">
                    <div className="flex items-center gap-3">
                      <div className="text-xs font-semibold text-primary bg-primary/10 px-2 py-1 rounded-md whitespace-nowrap">
                        {DAY_NAMES[r.dayOfWeek]}
                      </div>
                      <div>
                        <p className="text-sm font-medium">{r.label}</p>
                        <p className="text-xs text-muted-foreground">{r.startTime} — {r.endTime}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => toggleRoutineNotification(r)}
                        title={r.notificationEnabled ? "Bildirimi kapat" : "Bildirimi aç"}
                        className={`p-1.5 rounded-md transition-colors ${r.notificationEnabled ? "text-primary bg-primary/10" : "text-muted-foreground hover:bg-muted"}`}
                      >
                        <Bell className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => deleteRoutine(r.id)}
                        className="p-1.5 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Add new routine */}
              <div className="p-4 rounded-xl border border-dashed border-primary/30 bg-primary/5 space-y-3">
                <p className="text-sm font-semibold text-primary">Yeni Rutin Ekle</p>
                <div className="grid grid-cols-2 gap-2">
                  <div className="col-span-2 space-y-1">
                    <Label className="text-xs">Rutin Adı</Label>
                    <Input
                      placeholder="ör. Dershane çıkışı, Okul saati..."
                      value={newRoutine.label}
                      onChange={e => setNewRoutine(p => ({ ...p, label: e.target.value }))}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Gün</Label>
                    <select
                      value={newRoutine.dayOfWeek}
                      onChange={e => setNewRoutine(p => ({ ...p, dayOfWeek: parseInt(e.target.value) }))}
                      className="w-full px-3 py-2 rounded-md border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                    >
                      {DAY_NAMES.map((d, i) => <option key={i} value={i}>{d}</option>)}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Başlangıç</Label>
                    <Input type="time" value={newRoutine.startTime} onChange={e => setNewRoutine(p => ({ ...p, startTime: e.target.value }))} />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Bitiş</Label>
                    <Input type="time" value={newRoutine.endTime} onChange={e => setNewRoutine(p => ({ ...p, endTime: e.target.value }))} />
                  </div>
                  <div className="col-span-2">
                    <Button size="sm" className="w-full" onClick={addRoutine} disabled={!newRoutine.label.trim()}>
                      <Plus className="h-4 w-4 mr-1" /> Ekle
                    </Button>
                  </div>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* --- Parent Mode Card --- */}
      <Card className="shadow-sm border-primary/10">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-4 w-4 text-primary" /> Veli Takip Modu
          </CardTitle>
          <CardDescription>
            Haftalık ilerleme raporlarını oluştur ve velinin e-postasına gönder.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="parentEmail" className="flex items-center gap-2">
              <Mail className="h-3.5 w-3.5" /> Veli E-posta Adresi
            </Label>
            <Input
              id="parentEmail"
              name="parentEmail"
              type="email"
              value={formData.parentEmail}
              onChange={handleChange}
              placeholder="veli@ornek.com"
            />
          </div>

          <div className="flex gap-3">
            <Button
              variant="outline"
              onClick={generateReport}
              disabled={reportLoading}
              className="flex-1"
            >
              {reportLoading ? (
                <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Rapor Hazırlanıyor...</>
              ) : (
                <><FileText className="h-4 w-4 mr-2" /> Rapor Oluştur</>
              )}
            </Button>
            {report && (
              <>
                <Button variant="outline" size="icon" onClick={downloadReport} title="İndir">
                  <Download className="h-4 w-4" />
                </Button>
                {formData.parentEmail && (
                  <Button variant="outline" size="icon" onClick={emailReport} title="E-posta gönder">
                    <Mail className="h-4 w-4" />
                  </Button>
                )}
              </>
            )}
          </div>

          {report && (
            <div className="mt-4 p-4 rounded-xl border bg-muted/30 max-h-80 overflow-y-auto">
              <p className="text-xs text-muted-foreground mb-3 flex items-center justify-between">
                <span>Oluşturulma: {new Date(report.generatedAt).toLocaleString("tr-TR")}</span>
              </p>
              <div className="prose prose-sm max-w-none text-sm whitespace-pre-wrap font-mono leading-relaxed">
                {report.reportMarkdown}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
