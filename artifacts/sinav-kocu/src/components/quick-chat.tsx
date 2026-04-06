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
  MessageCircle,
  X,
  Send,
  Bot,
  User,
  Sparkles,
  LineChart,
  AlertTriangle,
  Heart,
} from "lucide-react";

function getAiStyle(content: string) {
  const text = content.toLowerCase();
  if (
    text.includes("harika") ||
    text.includes("tebrik") ||
    text.includes("süper") ||
    text.includes("aferin")
  ) {
    return {
      bg: "bg-green-50 border-green-200",
      icon: <Sparkles className="h-3.5 w-3.5 text-green-600" />,
      label: "Motivasyon",
    };
  }
  if (
    text.includes("dikkat") ||
    text.includes("uyarı") ||
    text.includes("eksik") ||
    text.includes(" az ")
  ) {
    return {
      bg: "bg-amber-50 border-amber-200",
      icon: <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />,
      label: "Uyarı",
    };
  }
  if (
    text.includes("analiz") ||
    text.includes("plan") ||
    text.includes("strateji")
  ) {
    return {
      bg: "bg-blue-50 border-blue-200",
      icon: <LineChart className="h-3.5 w-3.5 text-blue-600" />,
      label: "Analiz",
    };
  }
  return {
    bg: "bg-primary/5 border-primary/20",
    icon: <Heart className="h-3.5 w-3.5 text-primary" />,
    label: "Destek",
  };
}

// Persisted position key
const POS_KEY = "quick-chat-btn-pos";

function loadPos(): { x: number; y: number } {
  try {
    const raw = localStorage.getItem(POS_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      // Clamp to viewport
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const size = 56;
      return {
        x: Math.max(8, Math.min(p.x, vw - size - 8)),
        y: Math.max(8, Math.min(p.y, vh - size - 8)),
      };
    }
  } catch {}
  return { x: window.innerWidth - 72, y: window.innerHeight - 88 };
}

function ChatPanel({
  onClose,
}: {
  onClose: () => void;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();
  const [input, setInput] = useState("");

  const { data: history } = useGetCoachHistory();
  const { data: student } = useGetStudentProfile();
  const sendMsg = useSendCoachMessage();

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [history, sendMsg.isPending]);

  useEffect(() => {
    setTimeout(() => inputRef.current?.focus(), 80);
  }, []);

  // Close on Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  const handleSend = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      if (!input.trim() || sendMsg.isPending) return;
      const message = input.trim();
      setInput("");
      sendMsg.mutate(
        { data: { message } },
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: getGetCoachHistoryQueryKey() });
          },
        }
      );
    },
    [input, sendMsg, queryClient]
  );

  const firstName = student?.name?.split(" ")[0] ?? "";

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        display: "flex",
        flexDirection: "column",
        background: "hsl(var(--background))",
      }}
    >
      {/* Header */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "12px 16px",
          borderBottom: "1px solid hsl(var(--border))",
          background: "hsl(var(--card))",
          flexShrink: 0,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div
            style={{
              width: 40,
              height: 40,
              borderRadius: "50%",
              background: "hsl(var(--primary) / 0.1)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            <Bot style={{ width: 20, height: 20, color: "hsl(var(--primary))" }} />
          </div>
          <div>
            <p style={{ fontWeight: 600, fontSize: 14, margin: 0 }}>Sınav Koçu</p>
            <p
              style={{
                fontSize: 12,
                color: "hsl(var(--muted-foreground))",
                margin: 0,
                display: "flex",
                alignItems: "center",
                gap: 4,
              }}
            >
              <span
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: "50%",
                  background: "#22c55e",
                  display: "inline-block",
                }}
              />
              Her zaman buradayım
            </p>
          </div>
        </div>
        <button
          onClick={onClose}
          aria-label="Kapat"
          style={{
            width: 32,
            height: 32,
            borderRadius: "50%",
            border: "1px solid hsl(var(--border))",
            background: "transparent",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "hsl(var(--muted-foreground))",
          }}
        >
          <X style={{ width: 16, height: 16 }} />
        </button>
      </div>

      {/* Messages */}
      <div ref={scrollRef} style={{ flex: 1, overflowY: "auto", padding: 16, display: "flex", flexDirection: "column", gap: 16 }}>
        {(!history || history.length === 0) && !sendMsg.isPending && (
          <div style={{ display: "flex", gap: 12, maxWidth: "85%" }}>
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: "50%",
                background: "hsl(var(--muted))",
                border: "1px solid hsl(var(--border))",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              <Bot style={{ width: 20, height: 20, color: "hsl(var(--primary))" }} />
            </div>
            <div
              style={{
                padding: "12px 16px",
                borderRadius: "0 16px 16px 16px",
                border: "1px solid hsl(var(--primary) / 0.2)",
                background: "hsl(var(--primary) / 0.05)",
                fontSize: 14,
                lineHeight: 1.6,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 4, marginBottom: 6, fontSize: 11, fontWeight: 600, opacity: 0.6 }}>
                <Heart style={{ width: 12, height: 12 }} /> Destek
              </div>
              Selam {firstName}! Bugün nasılsın? Seni görmek çok iyi, çalışmaya başlamak için harika bir gün!
            </div>
          </div>
        )}

        {history?.map((msg) => {
          const isUser = msg.role === "user";
          const aiStyle = !isUser ? getAiStyle(msg.content) : null;
          return (
            <div
              key={msg.id}
              style={{
                display: "flex",
                gap: 12,
                maxWidth: "85%",
                marginLeft: isUser ? "auto" : undefined,
                flexDirection: isUser ? "row-reverse" : "row",
              }}
            >
              <div
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: "50%",
                  background: isUser ? "hsl(var(--primary))" : "hsl(var(--muted))",
                  border: isUser ? "none" : "1px solid hsl(var(--border))",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                  color: isUser ? "hsl(var(--primary-foreground))" : undefined,
                }}
              >
                {isUser ? (
                  <User style={{ width: 16, height: 16 }} />
                ) : (
                  <Bot style={{ width: 20, height: 20, color: "hsl(var(--primary))" }} />
                )}
              </div>
              <div
                style={{
                  padding: "12px 16px",
                  borderRadius: isUser ? "16px 0 16px 16px" : "0 16px 16px 16px",
                  border: `1px solid ${isUser ? "hsl(var(--primary))" : "hsl(var(--border))"}`,
                  background: isUser ? "hsl(var(--primary))" : "hsl(var(--card))",
                  color: isUser ? "hsl(var(--primary-foreground))" : "hsl(var(--foreground))",
                  fontSize: 14,
                  lineHeight: 1.6,
                  whiteSpace: "pre-wrap",
                }}
              >
                {!isUser && aiStyle && (
                  <div style={{ display: "flex", alignItems: "center", gap: 4, marginBottom: 6, fontSize: 11, fontWeight: 600, opacity: 0.6 }}>
                    {aiStyle.icon} {aiStyle.label}
                  </div>
                )}
                {msg.content}
              </div>
            </div>
          );
        })}

        {sendMsg.isPending && (
          <div style={{ display: "flex", gap: 12, maxWidth: "85%" }}>
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: "50%",
                background: "hsl(var(--muted))",
                border: "1px solid hsl(var(--border))",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              <Bot style={{ width: 20, height: 20, color: "hsl(var(--primary))" }} />
            </div>
            <div
              style={{
                padding: "12px 16px",
                borderRadius: "0 16px 16px 16px",
                background: "hsl(var(--muted) / 0.5)",
                border: "1px solid hsl(var(--border))",
                display: "flex",
                gap: 4,
                alignItems: "center",
              }}
            >
              {[0, 150, 300].map((delay, i) => (
                <span
                  key={i}
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: "50%",
                    background: "hsl(var(--primary) / 0.5)",
                    display: "inline-block",
                    animation: "bounce 1s infinite",
                    animationDelay: `${delay}ms`,
                  }}
                />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Quick suggestions */}
      {(!history || history.length === 0) && (
        <div
          style={{
            padding: "0 16px 8px",
            display: "flex",
            gap: 8,
            flexWrap: "wrap",
            flexShrink: 0,
          }}
        >
          {["Bugün nasıl çalışmalıyım?", "Zayıf konularıma bak", "Motivasyona ihtiyacım var"].map(
            (s) => (
              <button
                key={s}
                onClick={() => setInput(s)}
                style={{
                  fontSize: 12,
                  padding: "6px 12px",
                  borderRadius: 999,
                  border: "1px solid hsl(var(--primary) / 0.3)",
                  color: "hsl(var(--primary))",
                  background: "hsl(var(--primary) / 0.05)",
                  cursor: "pointer",
                }}
              >
                {s}
              </button>
            )
          )}
        </div>
      )}

      {/* Input */}
      <div
        style={{
          padding: 16,
          borderTop: "1px solid hsl(var(--border))",
          background: "hsl(var(--card))",
          flexShrink: 0,
        }}
      >
        <form onSubmit={handleSend} style={{ position: "relative", display: "flex", alignItems: "center" }}>
          <Input
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Koçuna bir şey sor..."
            className="pr-12 py-6 rounded-full text-base"
            disabled={sendMsg.isPending}
          />
          <Button
            type="submit"
            size="icon"
            className="absolute right-1.5 h-9 w-9 rounded-full"
            disabled={!input.trim() || sendMsg.isPending}
          >
            <Send style={{ width: 16, height: 16 }} />
          </Button>
        </form>
      </div>
    </div>
  );
}

export function QuickChat() {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);

  // Dragging state (refs to avoid re-renders during drag)
  const dragging = useRef(false);
  const dragOffset = useRef({ x: 0, y: 0 });
  const posRef = useRef<{ x: number; y: number } | null>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const didDrag = useRef(false);

  // Initialize position after mount (window dimensions available)
  useEffect(() => {
    const p = loadPos();
    setPos(p);
    posRef.current = p;
  }, []);

  const updatePos = useCallback((x: number, y: number) => {
    const size = 56;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const clamped = {
      x: Math.max(8, Math.min(x, vw - size - 8)),
      y: Math.max(8, Math.min(y, vh - size - 8)),
    };
    posRef.current = clamped;
    setPos(clamped);
  }, []);

  // ---- Mouse drag ----
  const onMouseDown = useCallback(
    (e: React.MouseEvent) => {
      if (open) return;
      e.preventDefault();
      dragging.current = true;
      didDrag.current = false;
      dragOffset.current = {
        x: e.clientX - (posRef.current?.x ?? 0),
        y: e.clientY - (posRef.current?.y ?? 0),
      };

      const onMove = (ev: MouseEvent) => {
        if (!dragging.current) return;
        didDrag.current = true;
        updatePos(ev.clientX - dragOffset.current.x, ev.clientY - dragOffset.current.y);
      };
      const onUp = () => {
        dragging.current = false;
        window.removeEventListener("mousemove", onMove);
        window.removeEventListener("mouseup", onUp);
        if (posRef.current) {
          try {
            localStorage.setItem(POS_KEY, JSON.stringify(posRef.current));
          } catch {}
        }
      };
      window.addEventListener("mousemove", onMove);
      window.addEventListener("mouseup", onUp);
    },
    [open, updatePos]
  );

  // ---- Touch drag ----
  const onTouchStart = useCallback(
    (e: React.TouchEvent) => {
      if (open) return;
      const touch = e.touches[0];
      dragging.current = true;
      didDrag.current = false;
      dragOffset.current = {
        x: touch.clientX - (posRef.current?.x ?? 0),
        y: touch.clientY - (posRef.current?.y ?? 0),
      };

      const onMove = (ev: TouchEvent) => {
        if (!dragging.current) return;
        ev.preventDefault();
        didDrag.current = true;
        const t = ev.touches[0];
        updatePos(t.clientX - dragOffset.current.x, t.clientY - dragOffset.current.y);
      };
      const onEnd = () => {
        dragging.current = false;
        window.removeEventListener("touchmove", onMove);
        window.removeEventListener("touchend", onEnd);
        if (posRef.current) {
          try {
            localStorage.setItem(POS_KEY, JSON.stringify(posRef.current));
          } catch {}
        }
      };
      window.addEventListener("touchmove", onMove, { passive: false });
      window.addEventListener("touchend", onEnd);
    },
    [open, updatePos]
  );

  const handleClick = useCallback(() => {
    if (didDrag.current) {
      didDrag.current = false;
      return;
    }
    setOpen(true);
  }, []);

  if (!pos) return null;

  return createPortal(
    <>
      {/* Draggable floating button */}
      {!open && (
        <button
          ref={btnRef}
          onMouseDown={onMouseDown}
          onTouchStart={onTouchStart}
          onClick={handleClick}
          aria-label="Koçla sohbet et"
          style={{
            position: "fixed",
            left: pos.x,
            top: pos.y,
            zIndex: 9998,
            width: 56,
            height: 56,
            borderRadius: "50%",
            background: "hsl(var(--primary))",
            color: "hsl(var(--primary-foreground))",
            border: "none",
            cursor: "grab",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            boxShadow: "0 4px 20px hsl(var(--primary) / 0.4)",
            touchAction: "none",
            userSelect: "none",
            transition: "box-shadow 0.2s, transform 0.1s",
          }}
          onMouseEnter={(e) => {
            (e.currentTarget as HTMLButtonElement).style.transform = "scale(1.08)";
          }}
          onMouseLeave={(e) => {
            (e.currentTarget as HTMLButtonElement).style.transform = "scale(1)";
          }}
        >
          <MessageCircle style={{ width: 26, height: 26 }} />
        </button>
      )}

      {/* Full-screen chat panel — only mounted when open */}
      {open && <ChatPanel onClose={() => setOpen(false)} />}
    </>,
    document.body
  );
}
