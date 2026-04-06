import { useState, useEffect, useRef, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Play, Pause, RotateCcw, Coffee, BookOpen } from "lucide-react";

const WORK_MINUTES = 25;
const BREAK_MINUTES = 5;

const MOTIVATIONAL_MESSAGES = [
  "Harika bir seans tamamladın! Her adım seni hedefe yaklaştırıyor.",
  "Muhteşemsin! 25 dakika odaklanmak kolay değil, ama sen başardın.",
  "Bravo! Beynin şimdi molayı hak etti, biraz nefes al.",
  "Tebrikler! Bir seans daha bitti. Tutarlılık seni zirvede tutacak.",
  "Aferin! Her pomodoro hedefine birer adım daha yaklaştırıyor seni.",
];

const BREAK_MESSAGES = [
  "Mola zamanı! Biraz su iç ve gözlerini dinlendir.",
  "Beynini şarj et! 5 dakika dinlenince çok daha verimli olacaksın.",
  "Hak ettin bu molayı! Kısa bir yürüyüş bile harika olur.",
];

interface PomodoroTimerProps {
  onSessionComplete?: (minutes: number) => void;
}

export function PomodoroTimer({ onSessionComplete }: PomodoroTimerProps) {
  const [isWork, setIsWork] = useState(true);
  const [secondsLeft, setSecondsLeft] = useState(WORK_MINUTES * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [completedPomodoros, setCompletedPomodoros] = useState(0);
  const [message, setMessage] = useState<string | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const prevSecondsRef = useRef(secondsLeft);

  const totalSeconds = isWork ? WORK_MINUTES * 60 : BREAK_MINUTES * 60;
  const progress = ((totalSeconds - secondsLeft) / totalSeconds) * 100;

  const showMessage = useCallback((msgs: string[]) => {
    const msg = msgs[Math.floor(Math.random() * msgs.length)];
    setMessage(msg);
    setTimeout(() => setMessage(null), 6000);
  }, []);

  useEffect(() => {
    if (isRunning) {
      intervalRef.current = setInterval(() => {
        setSecondsLeft((prev) => {
          if (prev <= 1) {
            clearInterval(intervalRef.current!);
            setIsRunning(false);
            if (isWork) {
              setCompletedPomodoros((c) => c + 1);
              showMessage(MOTIVATIONAL_MESSAGES);
              onSessionComplete?.(WORK_MINUTES);
              setTimeout(() => {
                setIsWork(false);
                setSecondsLeft(BREAK_MINUTES * 60);
              }, 500);
            } else {
              showMessage(BREAK_MESSAGES);
              setTimeout(() => {
                setIsWork(true);
                setSecondsLeft(WORK_MINUTES * 60);
              }, 500);
            }
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current);
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isRunning, isWork, showMessage, onSessionComplete]);

  const reset = () => {
    setIsRunning(false);
    setIsWork(true);
    setSecondsLeft(WORK_MINUTES * 60);
    setMessage(null);
  };

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const ss = String(secondsLeft % 60).padStart(2, "0");

  const circumference = 2 * Math.PI * 54;
  const strokeDashoffset = circumference - (progress / 100) * circumference;

  return (
    <Card className="shadow-sm border-primary/20">
      <CardHeader className="pb-2">
        <CardTitle className="text-base flex items-center gap-2">
          {isWork ? <BookOpen className="h-4 w-4 text-primary" /> : <Coffee className="h-4 w-4 text-amber-500" />}
          {isWork ? "Pomodoro Sayacı" : "Mola Zamanı"}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col items-center gap-4 pt-2">
        {/* Circular progress */}
        <div className="relative w-36 h-36">
          <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120">
            <circle
              cx="60" cy="60" r="54"
              fill="none"
              stroke="hsl(var(--muted))"
              strokeWidth="8"
            />
            <circle
              cx="60" cy="60" r="54"
              fill="none"
              stroke={isWork ? "hsl(var(--primary))" : "hsl(38 92% 50%)"}
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              style={{ transition: "stroke-dashoffset 0.5s ease" }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-3xl font-bold tabular-nums tracking-tight">{mm}:{ss}</span>
            <span className="text-xs text-muted-foreground mt-0.5">
              {isWork ? "Odaklanma" : "Dinlenme"}
            </span>
          </div>
        </div>

        {/* Stats */}
        {completedPomodoros > 0 && (
          <div className="flex gap-1">
            {Array.from({ length: completedPomodoros }).map((_, i) => (
              <div key={i} className="w-3 h-3 rounded-full bg-primary" />
            ))}
          </div>
        )}

        {/* Motivational message */}
        {message && (
          <div className="text-center px-3 py-2 rounded-xl bg-primary/10 border border-primary/20 animate-in slide-in-from-bottom-2 duration-300">
            <p className="text-xs text-primary font-medium leading-snug">{message}</p>
          </div>
        )}

        {/* Controls */}
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="icon"
            className="h-9 w-9 rounded-full"
            onClick={reset}
            data-testid="pomodoro-reset"
          >
            <RotateCcw className="h-4 w-4" />
          </Button>
          <Button
            size="lg"
            className="rounded-full px-8 gap-2"
            onClick={() => setIsRunning((r) => !r)}
            data-testid="pomodoro-toggle"
          >
            {isRunning ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}
            {isRunning ? "Durdur" : "Baslat"}
          </Button>
        </div>

        <p className="text-xs text-muted-foreground text-center">
          {completedPomodoros} pomodoro tamamlandi · {completedPomodoros * WORK_MINUTES} dakika odaklanma
        </p>
      </CardContent>
    </Card>
  );
}
