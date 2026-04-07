import { useState, useRef, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import {
  useGetCoachHistory,
  useSendCoachMessage,
  getGetCoachHistoryQueryKey,
  useGetStudentProfile,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  MessageCircle, X, Send, Bot, User,
  Sparkles, LineChart, AlertTriangle, Heart, Mic, MicOff,
} from "lucide-react";

// ---- Types ----
declare global {
  interface Window {
    SpeechRecognition?: new () => SpeechRecognition;
    webkitSpeechRecognition?: new () => SpeechRecognition;
  }
}

// ---- AI style ----
function getAiStyle(content: string) {
  const t = content.toLowerCase();
  if (t.includes("harika") || t.includes("tebrik") || t.includes("süper") || t.includes("aferin"))
    return { bg: "bg-green-50 border-green-200", icon: <Sparkles className="h-3.5 w-3.5 text-green-600" />, label: "Motivasyon" };
  if (t.includes("dikkat") || t.includes("uyarı") || t.includes("eksik"))
    return { bg: "bg-amber-50 border-amber-200", icon: <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />, label: "Uyarı" };
  if (t.includes("analiz") || t.includes("plan") || t.includes("strateji"))
    return { bg: "bg-blue-50 border-blue-200", icon: <LineChart className="h-3.5 w-3.5 text-blue-600" />, label: "Analiz" };
  return { bg: "bg-primary/5 border-primary/20", icon: <Heart className="h-3.5 w-3.5 text-primary" />, label: "Destek" };
}

// ---- Emotion/stress detection from user messages ----
const STRESS_PATTERNS = [
  /sıkıldım|bunaldım|yoruldum|zor|yapamıyorum|başaramıyorum|üzgün|kötü|endişe|korku|panik/i,
  /nasıl yapacağım|nereden başlayacağım|anlamıyorum|pes etmek|bırakmak/i,
];
const POSITIVE_PATTERNS = [
  /harika|mükemmel|başardım|iyi hissediyorum|mutluyum|tamamladım|bitirdim|güzel/i,
];

function getStressLevel(messages: Array<{ role: string; content: string }>): "calm" | "normal" | "stressed" {
  const recent = messages.filter(m => m.role === "user").slice(-3);
  if (recent.length === 0) return "calm";
  const stressCount = recent.filter(m => STRESS_PATTERNS.some(p => p.test(m.content))).length;
  const positiveCount = recent.filter(m => POSITIVE_PATTERNS.some(p => p.test(m.content))).length;
  if (stressCount >= 2) return "stressed";
  if (positiveCount >= 1) return "calm";
  return "normal";
}

const STRESS_BADGES = {
  calm: { label: "Sakin", color: "#22c55e", bg: "#f0fdf4" },
  normal: { label: "Normal", color: "#f59e0b", bg: "#fffbeb" },
  stressed: { label: "Gergin", color: "#ef4444", bg: "#fef2f2" },
};

// ---- Draggable button position ----
const POS_KEY = "quick-chat-btn-pos";

function loadPos(): { x: number; y: number } {
  try {
    const raw = localStorage.getItem(POS_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      const vw = window.innerWidth, vh = window.innerHeight, sz = 56;
      return { x: Math.max(8, Math.min(p.x, vw - sz - 8)), y: Math.max(8, Math.min(p.y, vh - sz - 8)) };
    }
  } catch {}
  return { x: window.innerWidth - 80, y: window.innerHeight - 96 };
}

// ---- Voice recognition hook ----
function useVoiceInput(onResult: (text: string) => void) {
  const [listening, setListening] = useState(false);
  const recogRef = useRef<SpeechRecognition | null>(null);
  const supported = typeof window !== "undefined" && (!!window.SpeechRecognition || !!window.webkitSpeechRecognition);

  const startListening = useCallback(() => {
    if (!supported) return;
    const SR = window.SpeechRecognition ?? window.webkitSpeechRecognition;
    if (!SR) return;
    const recog = new SR();
    recog.lang = "tr-TR";
    recog.interimResults = false;
    recog.maxAlternatives = 1;
    recog.onresult = (e: SpeechRecognitionEvent) => {
      const text = e.results[0]?.[0]?.transcript ?? "";
      if (text) onResult(text);
    };
    recog.onend = () => setListening(false);
    recog.onerror = () => setListening(false);
    recog.start();
    recogRef.current = recog;
    setListening(true);
  }, [supported, onResult]);

  const stopListening = useCallback(() => {
    recogRef.current?.stop();
    setListening(false);
  }, []);

  return { listening, startListening, stopListening, supported };
}

// ---- Chat Panel ----
function ChatPanel({ onClose }: { onClose: () => void }) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();
  const [input, setInput] = useState("");

  const { data: history } = useGetCoachHistory();
  const { data: student } = useGetStudentProfile();
  const sendMsg = useSendCoachMessage();

  const stressLevel = history ? getStressLevel(history) : "calm";
  const stressBadge = STRESS_BADGES[stressLevel];

  const voice = useVoiceInput((text) => setInput(prev => (prev ? prev + " " + text : text)));

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [history, sendMsg.isPending]);

  useEffect(() => {
    setTimeout(() => inputRef.current?.focus(), 80);
  }, []);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  const handleSend = useCallback((e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || sendMsg.isPending) return;
    const message = input.trim();
    setInput("");
    sendMsg.mutate({ data: { message } }, {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetCoachHistoryQueryKey() }),
    });
  }, [input, sendMsg, queryClient]);

  const firstName = student?.name?.split(" ")[0] ?? "";

  const S = { // inline style helpers
    panel: { position: "fixed" as const, inset: 0, zIndex: 9999, display: "flex", flexDirection: "column" as const, background: "hsl(var(--background))" },
    header: { display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 16px", borderBottom: "1px solid hsl(var(--border))", background: "hsl(var(--card))", flexShrink: 0 },
    messages: { flex: 1, overflowY: "auto" as const, padding: 16, display: "flex", flexDirection: "column" as const, gap: 14 },
    input: { padding: 16, borderTop: "1px solid hsl(var(--border))", background: "hsl(var(--card))", flexShrink: 0 },
    avatar: (isUser: boolean) => ({
      width: 36, height: 36, borderRadius: "50%", flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center",
      background: isUser ? "hsl(var(--primary))" : "hsl(var(--muted))",
      border: isUser ? "none" : "1px solid hsl(var(--border))",
    }),
    bubble: (isUser: boolean) => ({
      padding: "11px 15px", borderRadius: isUser ? "16px 0 16px 16px" : "0 16px 16px 16px",
      border: `1px solid ${isUser ? "hsl(var(--primary))" : "hsl(var(--border))"}`,
      background: isUser ? "hsl(var(--primary))" : "hsl(var(--card))",
      color: isUser ? "hsl(var(--primary-foreground))" : "hsl(var(--foreground))",
      fontSize: 14, lineHeight: 1.6, whiteSpace: "pre-wrap" as const,
    }),
  };

  return (
    <div style={S.panel}>
      {/* Header */}
      <div style={S.header}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ width: 40, height: 40, borderRadius: "50%", background: "hsl(var(--primary) / 0.1)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Bot style={{ width: 20, height: 20, color: "hsl(var(--primary))" }} />
          </div>
          <div>
            <p style={{ fontWeight: 600, fontSize: 14, margin: 0 }}>Sınav Koçu</p>
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <span style={{ fontSize: 11, color: "hsl(var(--muted-foreground))", display: "flex", alignItems: "center", gap: 4 }}>
                <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#22c55e", display: "inline-block" }} />
                Çevrimiçi
              </span>
              {/* Stress/Emotion badge */}
              {history && history.length > 0 && (
                <span style={{ fontSize: 10, fontWeight: 600, padding: "1px 7px", borderRadius: 999, background: stressBadge.bg, color: stressBadge.color, border: `1px solid ${stressBadge.color}30` }}>
                  {stressBadge.label}
                </span>
              )}
            </div>
          </div>
        </div>
        <button onClick={onClose} aria-label="Kapat" style={{ width: 32, height: 32, borderRadius: "50%", border: "1px solid hsl(var(--border))", background: "transparent", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: "hsl(var(--muted-foreground))" }}>
          <X style={{ width: 16, height: 16 }} />
        </button>
      </div>

      {/* Messages */}
      <div ref={scrollRef} style={S.messages}>
        {(!history || history.length === 0) && !sendMsg.isPending && (
          <div style={{ display: "flex", gap: 10, maxWidth: "85%" }}>
            <div style={S.avatar(false)}><Bot style={{ width: 20, height: 20, color: "hsl(var(--primary))" }} /></div>
            <div style={{ padding: "11px 15px", borderRadius: "0 16px 16px 16px", border: "1px solid hsl(var(--primary) / 0.2)", background: "hsl(var(--primary) / 0.05)", fontSize: 14, lineHeight: 1.6 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 4, marginBottom: 5, fontSize: 11, fontWeight: 600, opacity: 0.6 }}>
                <Heart style={{ width: 12, height: 12 }} /> Destek
              </div>
              Selam {firstName}! Bugün nasılsın? Seninle çalışmak harika, istersen başlayalım!
            </div>
          </div>
        )}

        {history?.map((msg) => {
          const isUser = msg.role === "user";
          const style = !isUser ? getAiStyle(msg.content) : null;
          return (
            <div key={msg.id} style={{ display: "flex", gap: 10, maxWidth: "85%", marginLeft: isUser ? "auto" : undefined, flexDirection: isUser ? "row-reverse" : "row" }}>
              <div style={S.avatar(isUser)}>
                {isUser ? <User style={{ width: 14, height: 14 }} /> : <Bot style={{ width: 18, height: 18, color: "hsl(var(--primary))" }} />}
              </div>
              <div style={S.bubble(isUser)}>
                {!isUser && style && (
                  <div style={{ display: "flex", alignItems: "center", gap: 4, marginBottom: 5, fontSize: 11, fontWeight: 600, opacity: 0.6 }}>
                    {style.icon} {style.label}
                  </div>
                )}
                {msg.content}
              </div>
            </div>
          );
        })}

        {sendMsg.isPending && (
          <div style={{ display: "flex", gap: 10, maxWidth: "85%" }}>
            <div style={S.avatar(false)}><Bot style={{ width: 18, height: 18, color: "hsl(var(--primary))" }} /></div>
            <div style={{ padding: "11px 15px", borderRadius: "0 16px 16px 16px", background: "hsl(var(--muted) / 0.5)", border: "1px solid hsl(var(--border))", display: "flex", gap: 4, alignItems: "center" }}>
              {[0, 150, 300].map((d, i) => (
                <span key={i} className="animate-bounce" style={{ width: 8, height: 8, borderRadius: "50%", background: "hsl(var(--primary) / 0.5)", display: "inline-block", animationDelay: `${d}ms` }} />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Stress-aware prompt */}
      {stressLevel === "stressed" && history && history.length > 0 && (
        <div style={{ padding: "0 16px 8px", flexShrink: 0 }}>
          <div style={{ padding: "8px 12px", borderRadius: 12, background: "#fef2f2", border: "1px solid #fecaca", fontSize: 12, color: "#b91c1c" }}>
            Biraz stresli görünüyorsun. Derin bir nefes al, her şey yoluna girecek.
          </div>
        </div>
      )}

      {/* Quick suggestions */}
      {(!history || history.length === 0) && (
        <div style={{ padding: "0 16px 8px", display: "flex", gap: 8, flexWrap: "wrap", flexShrink: 0 }}>
          {["Bugün nasıl çalışmalıyım?", "Zayıf konularıma bak", "Motivasyona ihtiyacım var"].map(s => (
            <button key={s} onClick={() => setInput(s)} style={{ fontSize: 12, padding: "5px 11px", borderRadius: 999, border: "1px solid hsl(var(--primary) / 0.3)", color: "hsl(var(--primary))", background: "hsl(var(--primary) / 0.05)", cursor: "pointer" }}>
              {s}
            </button>
          ))}
        </div>
      )}

      {/* Input */}
      <div style={S.input}>
        <form onSubmit={handleSend} style={{ position: "relative", display: "flex", alignItems: "center", gap: 8 }}>
          {/* Voice button */}
          {voice.supported && (
            <button
              type="button"
              onClick={voice.listening ? voice.stopListening : voice.startListening}
              title={voice.listening ? "Sesi durdur" : "Sesli konuş (Türkçe)"}
              style={{
                width: 38, height: 38, borderRadius: "50%", border: "1px solid hsl(var(--border))",
                background: voice.listening ? "hsl(var(--primary))" : "hsl(var(--muted))",
                color: voice.listening ? "hsl(var(--primary-foreground))" : "hsl(var(--muted-foreground))",
                cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
                animation: voice.listening ? "pulse 1.5s infinite" : "none",
              }}
            >
              {voice.listening ? <MicOff style={{ width: 16, height: 16 }} /> : <Mic style={{ width: 16, height: 16 }} />}
            </button>
          )}
          <div style={{ flex: 1, position: "relative" }}>
            <Input
              ref={inputRef}
              value={input}
              onChange={e => setInput(e.target.value)}
              placeholder={voice.listening ? "Dinliyorum..." : "Koçuna bir şey sor..."}
              className="pr-12 py-6 rounded-full text-base"
              disabled={sendMsg.isPending}
            />
            <Button type="submit" size="icon" className="absolute right-1.5 top-1/2 -translate-y-1/2 h-9 w-9 rounded-full" disabled={!input.trim() || sendMsg.isPending}>
              <Send style={{ width: 16, height: 16 }} />
            </Button>
          </div>
        </form>
        {voice.listening && (
          <p style={{ textAlign: "center", fontSize: 11, color: "hsl(var(--primary))", marginTop: 6 }}>
            Seni dinliyorum, Türkçe konuşabilirsin...
          </p>
        )}
      </div>
    </div>
  );
}

// ---- Floating draggable button ----
export function QuickChat() {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const dragging = useRef(false);
  const dragOffset = useRef({ x: 0, y: 0 });
  const posRef = useRef<{ x: number; y: number } | null>(null);
  const didDrag = useRef(false);

  useEffect(() => {
    const p = loadPos();
    setPos(p);
    posRef.current = p;
  }, []);

  const clamp = useCallback((x: number, y: number) => {
    const sz = 56, vw = window.innerWidth, vh = window.innerHeight;
    return { x: Math.max(8, Math.min(x, vw - sz - 8)), y: Math.max(8, Math.min(y, vh - sz - 8)) };
  }, []);

  const onMouseDown = useCallback((e: React.MouseEvent) => {
    if (open) return;
    e.preventDefault();
    dragging.current = true;
    didDrag.current = false;
    dragOffset.current = { x: e.clientX - (posRef.current?.x ?? 0), y: e.clientY - (posRef.current?.y ?? 0) };
    const onMove = (ev: MouseEvent) => {
      if (!dragging.current) return;
      didDrag.current = true;
      const p = clamp(ev.clientX - dragOffset.current.x, ev.clientY - dragOffset.current.y);
      posRef.current = p;
      setPos(p);
    };
    const onUp = () => {
      dragging.current = false;
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
      if (posRef.current) { try { localStorage.setItem(POS_KEY, JSON.stringify(posRef.current)); } catch {} }
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  }, [open, clamp]);

  const onTouchStart = useCallback((e: React.TouchEvent) => {
    if (open) return;
    const touch = e.touches[0];
    dragging.current = true;
    didDrag.current = false;
    dragOffset.current = { x: touch.clientX - (posRef.current?.x ?? 0), y: touch.clientY - (posRef.current?.y ?? 0) };
    const onMove = (ev: TouchEvent) => {
      if (!dragging.current) return;
      ev.preventDefault();
      didDrag.current = true;
      const t = ev.touches[0];
      const p = clamp(t.clientX - dragOffset.current.x, t.clientY - dragOffset.current.y);
      posRef.current = p;
      setPos(p);
    };
    const onEnd = () => {
      dragging.current = false;
      window.removeEventListener("touchmove", onMove);
      window.removeEventListener("touchend", onEnd);
      if (posRef.current) { try { localStorage.setItem(POS_KEY, JSON.stringify(posRef.current)); } catch {} }
    };
    window.addEventListener("touchmove", onMove, { passive: false });
    window.addEventListener("touchend", onEnd);
  }, [open, clamp]);

  if (!pos) return null;

  return createPortal(
    <>
      {!open && (
        <button
          onMouseDown={onMouseDown}
          onTouchStart={onTouchStart}
          onClick={() => { if (!didDrag.current) setOpen(true); didDrag.current = false; }}
          aria-label="Koçla sohbet et"
          style={{
            position: "fixed", left: pos.x, top: pos.y, zIndex: 9998,
            width: 56, height: 56, borderRadius: "50%",
            background: "hsl(var(--primary))", color: "hsl(var(--primary-foreground))",
            border: "none", cursor: "grab", display: "flex", alignItems: "center", justifyContent: "center",
            boxShadow: "0 4px 20px hsl(var(--primary) / 0.4)", touchAction: "none", userSelect: "none",
          }}
          onMouseEnter={e => { (e.currentTarget as HTMLElement).style.transform = "scale(1.08)"; }}
          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.transform = "scale(1)"; }}
        >
          <MessageCircle style={{ width: 26, height: 26 }} />
        </button>
      )}
      {open && <ChatPanel onClose={() => setOpen(false)} />}
    </>,
    document.body
  );
}
