import { Link, useLocation } from "wouter";
import { 
  LayoutDashboard, 
  BookOpen, 
  CalendarDays, 
  History, 
  MessageSquare, 
  Settings 
} from "lucide-react";
import { cn } from "@/lib/utils";

const navigation = [
  { name: "Dashboard", href: "/", icon: LayoutDashboard },
  { name: "Subjects", href: "/subjects", icon: BookOpen },
  { name: "Study Plan", href: "/study-plan", icon: CalendarDays },
  { name: "Sessions", href: "/sessions", icon: History },
  { name: "AI Coach", href: "/coach", icon: MessageSquare },
  { name: "Settings", href: "/settings", icon: Settings },
];

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();

  return (
    <div className="min-h-[100dvh] flex bg-background">
      {/* Sidebar */}
      <div className="w-64 border-r bg-card/50 backdrop-blur flex flex-col fixed inset-y-0 z-10">
        <div className="h-16 flex items-center px-6 border-b border-border/50">
          <div className="flex items-center gap-2 text-primary">
            <BookOpen className="h-6 w-6" />
            <span className="text-lg font-bold tracking-tight">Sınav Koçu</span>
          </div>
        </div>
        <div className="flex-1 py-6 px-3 space-y-1 overflow-y-auto">
          {navigation.map((item) => {
            const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
            return (
              <Link
                key={item.name}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 px-3 py-2 rounded-md transition-colors text-sm font-medium",
                  isActive 
                    ? "bg-primary/10 text-primary" 
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                <item.icon className={cn("h-5 w-5", isActive ? "text-primary" : "text-muted-foreground")} />
                {item.name}
              </Link>
            );
          })}
        </div>
        <div className="p-4 border-t border-border/50 text-xs text-center text-muted-foreground">
          Your wise study companion
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 pl-64 flex flex-col min-h-[100dvh]">
        <main className="flex-1 p-8 max-w-6xl mx-auto w-full">
          {children}
        </main>
      </div>
    </div>
  );
}
