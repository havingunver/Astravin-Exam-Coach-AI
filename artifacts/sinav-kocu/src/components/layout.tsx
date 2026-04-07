import { Link, useLocation } from "wouter";
import { useState } from "react";
import { createPortal } from "react-dom";
import {
  LayoutDashboard, BookOpen, CalendarDays, Timer,
  MessageSquare, Settings, Users, X, Menu,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Kozmoz } from "@/components/kozmoz";

const navigation = [
  { name: "Ana Sayfa", href: "/", icon: LayoutDashboard },
  { name: "Derslerim", href: "/subjects", icon: BookOpen },
  { name: "Çalışma Planı", href: "/study-plan", icon: CalendarDays },
  { name: "Oturumlar", href: "/sessions", icon: Timer },
  { name: "Kozmoz", href: "/coach", icon: MessageSquare },
  { name: "Veli Takibi", href: "/parent", icon: Users },
  { name: "Ayarlar", href: "/settings", icon: Settings },
];

const mobileNav = navigation.slice(0, 5);

function Sidebar({ currentPath, onClose }: { currentPath: string; onClose?: () => void }) {
  return (
    <div className="h-full flex flex-col" style={{ background: "hsl(var(--sidebar))" }}>
      <div className="h-16 flex items-center justify-between px-5 shrink-0"
        style={{ borderBottom: "1px solid hsl(var(--sidebar-border))" }}>
        <div className="flex items-center gap-2.5">
          <Kozmoz size={36} animate={true} />
          <div>
            <span className="text-base font-bold tracking-tight" style={{ color: "hsl(var(--sidebar-foreground))" }}>Astravin</span>
            <p className="text-[10px] leading-none mt-0.5" style={{ color: "hsl(var(--sidebar-foreground) / 0.5)" }}>AI Çalışma Koçu</p>
          </div>
        </div>
        {onClose && (
          <button onClick={onClose} className="rounded-lg p-1.5 hover:bg-white/10 transition-colors" style={{ color: "hsl(var(--sidebar-foreground))" }}>
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      <nav className="flex-1 py-4 px-3 space-y-0.5 overflow-y-auto">
        {navigation.map((item) => {
          const isActive = currentPath === item.href || (item.href !== "/" && currentPath.startsWith(item.href));
          return (
            <Link key={item.name} href={item.href} onClick={onClose}
              className={cn("flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all text-sm font-medium")}
              style={isActive ? {
                background: "hsl(var(--sidebar-primary))",
                color: "hsl(var(--sidebar-primary-foreground))",
                fontWeight: 600,
              } : {
                color: "hsl(var(--sidebar-foreground) / 0.75)",
              }}
            >
              <item.icon style={{ width: 18, height: 18, flexShrink: 0 }} />
              {item.name}
            </Link>
          );
        })}
      </nav>

      <div className="p-4 shrink-0" style={{ borderTop: "1px solid hsl(var(--sidebar-border))" }}>
        <p className="text-[10px] text-center" style={{ color: "hsl(var(--sidebar-foreground) / 0.4)" }}>
          Kozmoz seninle, her adımda ✦
        </p>
      </div>
    </div>
  );
}

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-[100dvh] flex bg-background">
      {/* Desktop Sidebar */}
      <div className="hidden md:flex w-64 fixed inset-y-0 z-20 flex-col shadow-xl">
        <Sidebar currentPath={location} />
      </div>

      {/* Mobile Overlay + Sidebar */}
      {mobileOpen && createPortal(
        <>
          <div onClick={() => setMobileOpen(false)}
            style={{ position: "fixed", inset: 0, zIndex: 49, background: "rgba(0,0,0,0.5)", backdropFilter: "blur(4px)" }} />
          <div style={{ position: "fixed", top: 0, left: 0, bottom: 0, width: 280, zIndex: 50, boxShadow: "4px 0 30px rgba(75,0,130,0.3)" }}>
            <Sidebar currentPath={location} onClose={() => setMobileOpen(false)} />
          </div>
        </>,
        document.body
      )}

      {/* Main Content */}
      <div className="flex-1 md:pl-64 flex flex-col min-h-[100dvh]">
        {/* Mobile top bar */}
        <div className="md:hidden flex items-center gap-3 px-4 h-14 shrink-0 sticky top-0 z-30 shadow-sm"
          style={{ background: "hsl(var(--sidebar))", borderBottom: "1px solid hsl(var(--sidebar-border))" }}>
          <button onClick={() => setMobileOpen(true)}
            className="rounded-xl p-2 hover:bg-white/10 transition-colors"
            style={{ color: "hsl(var(--sidebar-foreground))" }}>
            <Menu className="h-5 w-5" />
          </button>
          <Kozmoz size={28} animate={false} />
          <span className="font-bold text-base tracking-tight" style={{ color: "hsl(var(--sidebar-foreground))" }}>Astravin</span>
        </div>

        <main className="flex-1 p-4 md:p-8 max-w-6xl mx-auto w-full pb-24 md:pb-8">
          {children}
        </main>

        {/* Mobile bottom tab bar */}
        <div className="md:hidden fixed bottom-0 inset-x-0 z-30 flex border-t"
          style={{ background: "hsl(var(--card))", borderColor: "hsl(var(--border))", paddingBottom: "env(safe-area-inset-bottom)" }}>
          {mobileNav.map((item) => {
            const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
            return (
              <Link key={item.name} href={item.href}
                className="flex-1 flex flex-col items-center gap-0.5 py-2.5 transition-colors"
                style={{ color: isActive ? "hsl(var(--primary))" : "hsl(var(--muted-foreground))" }}>
                <item.icon style={{ width: 20, height: 20 }} />
                <span className="text-[9px] font-medium leading-tight">{item.name.split(" ")[0]}</span>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
