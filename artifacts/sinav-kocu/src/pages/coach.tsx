import { useState, useRef, useEffect } from "react";
import { 
  useGetCoachHistory, 
  useSendCoachMessage,
  getGetCoachHistoryQueryKey
} from "@workspace/api-client-react";
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useQueryClient } from "@tanstack/react-query";
import { Send, BrainCircuit, Bot, User, Sparkles, LineChart, AlertTriangle, Heart } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

export default function Coach() {
  const { data: history, isLoading } = useGetCoachHistory();
  const sendMsg = useSendCoachMessage();
  const queryClient = useQueryClient();
  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [history, sendMsg.isPending]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;

    const message = input.trim();
    setInput("");

    // Optimistically add user message to UI (optional, but TanStack Query makes it easy if we want, 
    // for now we'll just wait for the response as the mutation is fast)
    
    sendMsg.mutate(
      { data: { message } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetCoachHistoryQueryKey() });
        }
      }
    );
  };

  // Mock sentiment styling based on content keywords since the API history doesn't store sentiment,
  // only the immediate response object does. But we can style based on clues or just give the AI a distinct style.
  const getAiStyle = (content: string) => {
    const text = content.toLowerCase();
    if (text.includes("harika") || text.includes("tebrik") || text.includes("süper")) {
      return { 
        bg: "bg-green-50 dark:bg-green-950/20 border-green-200 dark:border-green-900/50", 
        icon: <Sparkles className="h-4 w-4 text-green-600" />,
        label: "Motivating"
      };
    }
    if (text.includes("dikkat") || text.includes("uyarı") || text.includes("eksik")) {
      return { 
        bg: "bg-amber-50 dark:bg-amber-950/20 border-amber-200 dark:border-amber-900/50", 
        icon: <AlertTriangle className="h-4 w-4 text-amber-600" />,
        label: "Warning"
      };
    }
    if (text.includes("analiz") || text.includes("oran") || text.includes("plan")) {
      return { 
        bg: "bg-blue-50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-900/50", 
        icon: <LineChart className="h-4 w-4 text-blue-600" />,
        label: "Analytical"
      };
    }
    return { 
      bg: "bg-primary/5 border-primary/20", 
      icon: <Heart className="h-4 w-4 text-primary" />,
      label: "Encouraging"
    };
  };

  return (
    <div className="h-[calc(100vh-6rem)] flex flex-col animate-in fade-in duration-500">
      <div className="mb-6 shrink-0">
        <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
          <BrainCircuit className="h-8 w-8 text-primary" /> AI Study Coach
        </h1>
        <p className="text-muted-foreground mt-1">Your personal companion for motivation and advice.</p>
      </div>

      <Card className="flex-1 flex flex-col overflow-hidden shadow-sm border-primary/20">
        <CardContent 
          className="flex-1 overflow-y-auto p-4 space-y-6" 
          ref={scrollRef}
        >
          {isLoading ? (
            <div className="space-y-4">
              <Skeleton className="h-20 w-3/4 rounded-2xl rounded-tl-sm" />
              <Skeleton className="h-16 w-2/3 ml-auto rounded-2xl rounded-tr-sm" />
              <Skeleton className="h-24 w-3/4 rounded-2xl rounded-tl-sm" />
            </div>
          ) : history && history.length > 0 ? (
            history.map((msg) => {
              const isUser = msg.role === 'user';
              const aiStyle = !isUser ? getAiStyle(msg.content) : null;
              
              return (
                <div 
                  key={msg.id} 
                  className={`flex gap-3 max-w-[85%] ${isUser ? 'ml-auto flex-row-reverse' : ''}`}
                >
                  <div className={`shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${isUser ? 'bg-primary text-primary-foreground' : 'bg-muted border'}`}>
                    {isUser ? <User className="h-4 w-4" /> : <Bot className="h-5 w-5 text-primary" />}
                  </div>
                  <div 
                    className={`p-4 rounded-2xl border text-sm shadow-sm ${
                      isUser 
                        ? 'bg-primary text-primary-foreground rounded-tr-sm border-primary' 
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
            })
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-muted-foreground">
              <Bot className="h-16 w-16 mb-4 text-primary/30" />
              <h3 className="text-lg font-medium text-foreground">Merhaba! Ben Sınav Koçun.</h3>
              <p className="text-sm max-w-sm text-center mt-2">
                Çalışma programın, zorlandığın konular veya sadece motivasyon için bana yazabilirsin.
              </p>
            </div>
          )}

          {sendMsg.isPending && (
            <div className="flex gap-3 max-w-[85%]">
              <div className="shrink-0 w-8 h-8 rounded-full flex items-center justify-center bg-muted border">
                <Bot className="h-5 w-5 text-primary" />
              </div>
              <div className="p-4 rounded-2xl rounded-tl-sm bg-muted/50 border text-sm flex gap-1 items-center">
                <span className="w-1.5 h-1.5 rounded-full bg-primary/50 animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-1.5 h-1.5 rounded-full bg-primary/50 animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-1.5 h-1.5 rounded-full bg-primary/50 animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </div>
          )}
        </CardContent>
        <div className="p-4 bg-card border-t border-border/50">
          <form onSubmit={handleSend} className="relative flex items-center">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Mesajını yaz..."
              className="pr-12 py-6 rounded-full bg-muted/50 border-primary/20 focus-visible:ring-primary/50 text-base"
              disabled={sendMsg.isPending}
            />
            <Button 
              type="submit" 
              size="icon" 
              className="absolute right-1.5 h-9 w-9 rounded-full"
              disabled={!input.trim() || sendMsg.isPending}
            >
              <Send className="h-4 w-4" />
            </Button>
          </form>
        </div>
      </Card>
    </div>
  );
}
