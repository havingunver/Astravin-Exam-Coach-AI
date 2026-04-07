import { useState } from "react";
import { createPortal } from "react-dom";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { BookOpen, Target, Clock, ChevronRight, Star, Zap, TrendingUp, CheckCircle2 } from "lucide-react";

const BASE_URL = import.meta.env.BASE_URL?.replace(/\/$/, "") || "";

const EXAMS = ["YKS", "LGS", "KPSS", "DGS", "ALES"];
const LEVELS = [
  { id: "beginner", label: "Başlangıç", desc: "Konuların büyük kısmına daha çalışmadım", icon: Star },
  { id: "intermediate", label: "Orta", desc: "Bazı konuları biliyorum, bazılarında eksigim var", icon: TrendingUp },
  { id: "advanced", label: "İleri", desc: "Genel olarak hazırım, pekiştirme yapıyorum", icon: Zap },
];

interface OnboardingData {
  name: string;
  examName: string;
  examDate: string;
  targetUniversity: string;
  targetDepartment: string;
  dailyGoalMinutes: number;
  studentLevel: string;
  studyHoursAvailable: number;
}

interface OnboardingProps {
  onComplete: (data: OnboardingData) => Promise<void>;
}

export function Onboarding({ onComplete }: OnboardingProps) {
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<OnboardingData>({
    name: "",
    examName: "YKS",
    examDate: "",
    targetUniversity: "",
    targetDepartment: "",
    dailyGoalMinutes: 120,
    studentLevel: "intermediate",
    studyHoursAvailable: 4,
  });

  const totalSteps = 4;
  const progress = ((step) / totalSteps) * 100;

  const update = (key: keyof OnboardingData, value: string | number) =>
    setData((d) => ({ ...d, [key]: value }));

  const next = () => setStep((s) => Math.min(s + 1, totalSteps - 1));
  const handleFinish = async () => {
    setLoading(true);
    try {
      await onComplete(data);
    } finally {
      setLoading(false);
    }
  };

  const steps = [
    // Step 0: Welcome + Name
    <div key="step0" className="space-y-6">
      <div className="text-center space-y-3">
        <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center mx-auto">
          <BookOpen className="h-10 w-10 text-primary" />
        </div>
        <h2 className="text-2xl font-bold">Hoş Geldin!</h2>
        <p className="text-muted-foreground max-w-xs mx-auto text-sm">
          Sana özel bir çalışma deneyimi oluşturmak için birkaç soru soracağım.
        </p>
      </div>
      <div className="space-y-2">
        <label className="text-sm font-medium">Adın nedir?</label>
        <input
          autoFocus
          type="text"
          value={data.name}
          onChange={(e) => update("name", e.target.value)}
          placeholder="ör. Ali, Ayşe..."
          className="w-full px-4 py-3 rounded-xl border border-border bg-background text-base focus:outline-none focus:ring-2 focus:ring-primary/40"
        />
      </div>
      <Button
        className="w-full"
        size="lg"
        disabled={!data.name.trim()}
        onClick={next}
      >
        Devam Et <ChevronRight className="h-4 w-4 ml-1" />
      </Button>
    </div>,

    // Step 1: Exam info
    <div key="step1" className="space-y-6">
      <div>
        <h2 className="text-xl font-bold">Hangi sınava hazırlanıyorsun?</h2>
        <p className="text-muted-foreground text-sm mt-1">Koçun sana özel stratejiler geliştirecek.</p>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {EXAMS.map((exam) => (
          <button
            key={exam}
            onClick={() => update("examName", exam)}
            className={`py-3 rounded-xl border-2 text-sm font-semibold transition-all ${
              data.examName === exam
                ? "border-primary bg-primary/10 text-primary"
                : "border-border hover:border-primary/40"
            }`}
          >
            {exam}
          </button>
        ))}
      </div>
      <div className="space-y-2">
        <label className="text-sm font-medium">Sınav Tarihi (İsteğe Bağlı)</label>
        <input
          type="date"
          value={data.examDate}
          onChange={(e) => update("examDate", e.target.value)}
          className="w-full px-4 py-3 rounded-xl border border-border bg-background text-base focus:outline-none focus:ring-2 focus:ring-primary/40"
        />
      </div>
      <div className="space-y-2">
        <label className="text-sm font-medium">Hedef Üniversite / Bölüm (İsteğe Bağlı)</label>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="text"
            value={data.targetUniversity}
            onChange={(e) => update("targetUniversity", e.target.value)}
            placeholder="ör. İTÜ"
            className="px-4 py-3 rounded-xl border border-border bg-background text-base focus:outline-none focus:ring-2 focus:ring-primary/40"
          />
          <input
            type="text"
            value={data.targetDepartment}
            onChange={(e) => update("targetDepartment", e.target.value)}
            placeholder="ör. Bilgisayar Müh."
            className="px-4 py-3 rounded-xl border border-border bg-background text-base focus:outline-none focus:ring-2 focus:ring-primary/40"
          />
        </div>
      </div>
      <Button className="w-full" size="lg" onClick={next}>
        Devam Et <ChevronRight className="h-4 w-4 ml-1" />
      </Button>
    </div>,

    // Step 2: Level assessment
    <div key="step2" className="space-y-6">
      <div>
        <h2 className="text-xl font-bold">Genel hazırlık seviyeni nasıl değerlendirirsin?</h2>
        <p className="text-muted-foreground text-sm mt-1">Dürüst ol! Koçun buna göre sana yardım edecek.</p>
      </div>
      <div className="space-y-3">
        {LEVELS.map((l) => {
          const Icon = l.icon;
          return (
            <button
              key={l.id}
              onClick={() => update("studentLevel", l.id)}
              className={`w-full flex items-center gap-4 p-4 rounded-xl border-2 text-left transition-all ${
                data.studentLevel === l.id
                  ? "border-primary bg-primary/10"
                  : "border-border hover:border-primary/40"
              }`}
            >
              <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                data.studentLevel === l.id ? "bg-primary text-primary-foreground" : "bg-muted"
              }`}>
                <Icon className="h-5 w-5" />
              </div>
              <div>
                <p className="font-semibold">{l.label}</p>
                <p className="text-sm text-muted-foreground">{l.desc}</p>
              </div>
              {data.studentLevel === l.id && (
                <CheckCircle2 className="h-5 w-5 text-primary ml-auto" />
              )}
            </button>
          );
        })}
      </div>
      <Button className="w-full" size="lg" onClick={next}>
        Devam Et <ChevronRight className="h-4 w-4 ml-1" />
      </Button>
    </div>,

    // Step 3: Study time
    <div key="step3" className="space-y-6">
      <div>
        <h2 className="text-xl font-bold">Günlük ne kadar vakit ayırabilirsin?</h2>
        <p className="text-muted-foreground text-sm mt-1">Koçun gerçekçi bir plan hazırlasın.</p>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {[
          { hours: 1, label: "1 saat", desc: "Yoğun program" },
          { hours: 2, label: "2 saat", desc: "Orta tempo" },
          { hours: 3, label: "3 saat", desc: "İyi ilerleme" },
          { hours: 4, label: "4+ saat", desc: "Yoğun hazırlık" },
        ].map(({ hours, label, desc }) => (
          <button
            key={hours}
            onClick={() => {
              update("studyHoursAvailable", hours);
              update("dailyGoalMinutes", hours * 60);
            }}
            className={`p-4 rounded-xl border-2 text-left transition-all ${
              data.studyHoursAvailable === hours
                ? "border-primary bg-primary/10"
                : "border-border hover:border-primary/40"
            }`}
          >
            <p className="font-bold text-lg">{label}</p>
            <p className="text-sm text-muted-foreground">{desc}</p>
          </button>
        ))}
      </div>
      <div className="p-4 rounded-xl bg-primary/5 border border-primary/20 text-sm text-center text-primary">
        Günlük hedefin: <strong>{data.dailyGoalMinutes} dakika</strong> çalışma
      </div>
      <Button className="w-full" size="lg" disabled={loading} onClick={handleFinish}>
        {loading ? "Hazırlanıyor..." : "Hadi Başlayalım!"}
      </Button>
    </div>,
  ];

  return createPortal(
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 99999,
        background: "hsl(var(--background))",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "24px",
      }}
    >
      <div style={{ width: "100%", maxWidth: 480 }}>
        {/* Progress */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-muted-foreground">{step + 1} / {totalSteps}</span>
            <BookOpen className="h-5 w-5 text-primary" />
          </div>
          <Progress value={progress + (100 / totalSteps)} className="h-1.5" />
        </div>

        {/* Step content */}
        <div className="animate-in fade-in duration-300 slide-in-from-right-4">
          {steps[step]}
        </div>

        {step > 0 && (
          <button
            onClick={() => setStep((s) => s - 1)}
            className="mt-4 text-sm text-muted-foreground hover:text-foreground w-full text-center"
          >
            Geri dön
          </button>
        )}
      </div>
    </div>,
    document.body
  );
}
