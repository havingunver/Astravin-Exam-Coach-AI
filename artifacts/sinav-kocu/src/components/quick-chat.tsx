import { useState, useRef, useEffect } from "react";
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
  Minimize2,
} from "lucide-react";

function getAiStyle(content: string) {
  const text = content.toLowerCase();
  if (text.includes("harika") || text.includes("tebrik") || text.includes("süper") || text.includes("aferin")) {
    return {
      bg: "bg-green-50 border-green-200",
      icon: <Sparkles className="h-3.5 w-3.5 text-green-600" />,
      label: "Motivasyon",
    };
  }
  if (text.includes("dikkat") || text.includes("uyarı") || text.includes("eksik") || text.includes("az")) {
    return {
      bg: "bg-amber-50 border-amber-200",
      icon: <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />,
      label: "Uyarı",
    };
  }
  if (text.includes("analiz") || text.includes("oran") || text.includes("plan") || text.includes("strateji")) {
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

export function QuickChat() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();

  const { data: history } = useGetCoachHistory();
  const { data: student } = useGetStudentProfile();
  const sendMsg = useSendCoachMessage();

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [history, sendMsg.isPending]);

  useEffect(() => {
    if (open && inputRef.current) {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [open]);

  const handleSend = (e: React.FormEvent) => {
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
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend(e as unknown as React.FormEvent);
    }
  };

  return (
    <>
      {/* Floating Button */}
      <button
        onClick={() => setOpen(true)}
        data-testid="quick-chat-button"
        className={`fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full bg-primary text-primary-foreground shadow-lg flex items-center justify-center transition-all duration-300 hover:scale-110 active:scale-95 ${open ? "opacity-0 pointer-events-none scale-75" : "opacity-100"}`}
        aria-label="Koçla sohbet et"
      >
        <MessageCircle className="h-7 w-7" strokeWidth={2} />
        {history && history.length === 0 && (
          <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-green-500 border-2 border-white animate-pulse" />
        )}
      </button>

      {/* Full-screen Chat Overlay */}
      <div
        className={`fixed inset-0 z-50 flex flex-col transition-all duration-300 ${
          open ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
        style={{ background: "hsl(var(--background))" }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-card shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
              <Bot className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="font-semibold text-sm">Sınav Koçu</p>
              <p className="text-xs text-muted-foreground flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-green-500 inline-block" />
                Her zaman buradayım
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 rounded-full"
              onClick={() => setOpen(false)}
              aria-label="Küçült"
            >
              <Minimize2 className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 rounded-full"
              onClick={() => setOpen(false)}
              aria-label="Kapat"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Messages */}
        <div
          ref={scrollRef}
          className="flex-1 overflow-y-auto p-4 space-y-4"
        >
          {(!history || history.length === 0) && !sendMsg.isPending && (
            <div className="flex gap-3 max-w-[85%]">
              <div className="shrink-0 w-9 h-9 rounded-full flex items-center justify-center bg-muted border">
                <Bot className="h-5 w-5 text-primary" />
              </div>
              <div className="p-4 rounded-2xl rounded-tl-sm bg-primary/5 border border-primary/20 text-sm shadow-sm animate-in slide-in-from-left-4 duration-500">
                <div className="flex items-center gap-1.5 mb-2 text-xs font-semibold text-muted-foreground">
                  <Heart className="h-3.5 w-3.5 text-primary" /> Destek
                </div>
                <p className="whitespace-pre-wrap leading-relaxed">
                  Selam {student?.name?.split(" ")[0] ?? ""}! Bugün nasılsın? Seni görmek harika, çalışmaya başlamak için harika bir gün!
                </p>
              </div>
            </div>
          )}

          {history?.map((msg) => {
            const isUser = msg.role === "user";
            const aiStyle = !isUser ? getAiStyle(msg.content) : null;
            return (
              <div
                key={msg.id}
                className={`flex gap-3 max-w-[85%] animate-in fade-in duration-300 ${isUser ? "ml-auto flex-row-reverse" : ""}`}
              >
                <div
                  className={`shrink-0 w-9 h-9 rounded-full flex items-center justify-center ${
                    isUser ? "bg-primary text-primary-foreground" : "bg-muted border"
                  }`}
                >
                  {isUser ? <User className="h-4 w-4" /> : <Bot className="h-5 w-5 text-primary" />}
                </div>
                <div
                  className={`p-4 rounded-2xl border text-sm shadow-sm ${
                    isUser
                      ? "bg-primary text-primary-foreground rounded-tr-sm border-primary"
                      : `${aiStyle?.bg} rounded-tl-sm text-foreground`
                  }`}
                >
                  {!isUser && (
                    <div className="flex items-center gap-1.5 mb-2 text-xs font-semibold opacity-70">
                      {aiStyle?.icon} {aiStyle?.label}
                    </div>
                  )}
                  <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                </div>
              </div>
            );
          })}

          {sendMsg.isPending && (
            <div className="flex gap-3 max-w-[85%] animate-in fade-in duration-300">
              <div className="shrink-0 w-9 h-9 rounded-full flex items-center justify-center bg-muted border">
                <Bot className="h-5 w-5 text-primary" />
              </div>
              <div className="p-4 rounded-2xl rounded-tl-sm bg-muted/50 border text-sm flex gap-1.5 items-center h-12">
                {[0, 150, 300].map((delay, i) => (
                  <span
                    key={i}
                    className="w-2 h-2 rounded-full bg-primary/50 animate-bounce"
                    style={{ animationDelay: `${delay}ms` }}
                  />
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Quick suggestions */}
        {(!history || history.length === 0) && (
          <div className="px-4 pb-2 flex gap-2 flex-wrap shrink-0">
            {[
              "Bugün nasil calismaliyim?",
              "Zayif konularima bak",
              "Motivasyona ihtiyacim var",
            ].map((suggestion) => (
              <button
                key={suggestion}
                onClick={() => setInput(suggestion)}
                className="text-xs px-3 py-1.5 rounded-full border border-primary/30 text-primary bg-primary/5 hover:bg-primary/10 transition-colors"
              >
                {suggestion}
              </button>
            ))}
          </div>
        )}

        {/* Input */}
        <div className="p-4 border-t border-border bg-card shrink-0">
          <form onSubmit={handleSend} className="relative flex items-center gap-2">
            <Input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Koçuna bir şey sor..."
              className="pr-12 py-6 rounded-full bg-muted/50 border-primary/20 focus-visible:ring-primary/50 text-base"
              disabled={sendMsg.isPending}
              data-testid="quick-chat-input"
            />
            <Button
              type="submit"
              size="icon"
              className="absolute right-1.5 h-9 w-9 rounded-full"
              disabled={!input.trim() || sendMsg.isPending}
              data-testid="quick-chat-send"
            >
              <Send className="h-4 w-4" />
            </Button>
          </form>
        </div>
      </div>
    </>
  );
}
