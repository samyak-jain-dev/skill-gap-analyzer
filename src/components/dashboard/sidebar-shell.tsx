"use client";

import * as React from "react";
import {
  LayoutDashboard,
  Layers,
  BarChart3,
  Compass,
  Route,
  Bot,
  Briefcase,
  Activity,
  Bell,
  Settings,
  Menu,
  X,
  LogOut,
  Sparkles,
  Sun,
  Moon,
  Cpu,
} from "lucide-react";
import { DashboardPayload, DashboardSectionId } from "@/types/dashboard";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface SidebarShellProps {
  data: DashboardPayload;
  activeSection: DashboardSectionId;
  onNavigate: (section: DashboardSectionId) => void;
  onTargetRoleChange: (roleId: string) => Promise<void>;
  onLogout: () => Promise<void>;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{
  id: DashboardSectionId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "skills", label: "My Skills & Resume", icon: Layers },
  { id: "gap-analysis", label: "Skill Gap Analysis", icon: BarChart3 },
  { id: "recommendations", label: "Career Recommendations", icon: Compass },
  { id: "roadmap", label: "Learning Roadmap", icon: Route },
  { id: "assistant", label: "AI Career Assistant", icon: Bot },
  { id: "jd-analyzer", label: "Job Description Analyzer", icon: Briefcase },
  { id: "progress", label: "Progress Reports", icon: Activity },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "settings", label: "Profile & Settings", icon: Settings },
];

export function SidebarShell({
  data,
  activeSection,
  onNavigate,
  onTargetRoleChange,
  onLogout,
  children,
}: SidebarShellProps) {
  const drawerRef = React.useRef<HTMLDialogElement | null>(null);
  const scrollerRef = React.useRef<HTMLDivElement | null>(null);
  const sheetRef = React.useRef<HTMLElement | null>(null);
  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const [theme, setTheme] = React.useState<"light" | "dark">("light");
  const [switchingRole, setSwitchingRole] = React.useState(false);

  React.useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const updateFromSystem = () => {
      if (document.documentElement.classList.contains("dark")) {
        setTheme("dark");
      } else if (document.documentElement.classList.contains("light")) {
        setTheme("light");
      } else {
        setTheme(media.matches ? "dark" : "light");
      }
    };
    updateFromSystem();
    media.addEventListener("change", updateFromSystem);
    return () => media.removeEventListener("change", updateFromSystem);
  }, []);

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    document.documentElement.classList.remove("light", "dark");
    document.documentElement.classList.add(next);
    setTheme(next);
  };

  // Mobile navigation drawer per Modern Web Guidance (`navigation-drawer`)
  const openDrawer = () => {
    const drawer = drawerRef.current;
    const scroller = scrollerRef.current;
    if (!drawer || !scroller) return;
    if (!drawer.open) {
      drawer.showModal();
      setDrawerOpen(true);
      scroller.scrollTo({ left: 0, behavior: "auto" });
    }
  };

  const closeDrawer = React.useCallback(() => {
    const drawer = drawerRef.current;
    if (drawer?.open) {
      drawer.close();
    }
    setDrawerOpen(false);
  }, []);

  const handleSelectNav = (id: DashboardSectionId) => {
    onNavigate(id);
    closeDrawer();
  };

  const readiness = data.latestReport?.careerReadinessScore ?? 0;
  const currentTargetId =
    data.user?.profile?.targetRoleId || data.latestReport?.careerRoleId || "";

  const renderNavList = () => (
    <ul className="space-y-1 px-3 py-3">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const active = activeSection === item.id;
        const badgeCount =
          item.id === "notifications" && data.unreadNotificationCount > 0
            ? data.unreadNotificationCount
            : undefined;
        return (
          <li key={item.id}>
            <button
              type="button"
              onClick={() => handleSelectNav(item.id)}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                active
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
            >
              <span className="flex items-center gap-3">
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </span>
              {badgeCount ? (
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 text-xs font-semibold",
                    active
                      ? "bg-primary-foreground/20 text-primary-foreground"
                      : "bg-primary/15 text-primary"
                  )}
                >
                  {badgeCount}
                </span>
              ) : null}
            </button>
          </li>
        );
      })}
    </ul>
  );

  return (
    <div className="flex min-h-screen bg-background">
      {/* Desktop Persistent Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-border bg-card lg:flex">
        <div className="flex items-center gap-2.5 border-b border-border px-5 py-4">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <div className="text-sm font-bold leading-tight">SkillBridge AI</div>
            <div className="text-[11px] text-muted-foreground">Career Automation Suite</div>
          </div>
        </div>

        {/* Mini Readiness Meter */}
        <div className="mx-3 mt-3 rounded-xl border border-border bg-muted/40 p-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-muted-foreground">Career Readiness</span>
            <span className="font-bold text-primary">{readiness}%</span>
          </div>
          <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-secondary">
            <div
              className="h-full rounded-full bg-primary transition-all"
              style={{ width: `${Math.min(100, Math.max(0, readiness))}%` }}
            />
          </div>
          <div className="mt-1.5 truncate text-[11px] text-muted-foreground">
            Target: {data.latestReport?.careerRole.title || "Select Role"}
          </div>
        </div>

        <nav aria-label="Primary dashboard navigation" className="flex-1 overflow-y-auto">
          {renderNavList()}
        </nav>

        <div className="border-t border-border p-3">
          <div className="mb-2 flex items-center justify-between px-2 text-xs">
            <span className="truncate font-medium text-foreground">
              {data.user?.fullName}
            </span>
            <Badge variant={data.aiStatus.geminiConfigured ? "success" : "secondary"}>
              {data.aiStatus.geminiConfigured ? "Gemini 4" : "RAG Mode"}
            </Badge>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={onLogout}
            className="w-full justify-start text-muted-foreground hover:text-destructive"
          >
            <LogOut className="h-4 w-4" />
            <span>Sign Out</span>
          </Button>
        </div>
      </aside>

      {/* Mobile Top-Layer Navigation Drawer (<dialog class="mwg-drawer">) */}
      <dialog
        ref={drawerRef}
        aria-label="Mobile dashboard navigation"
        onClick={(e) => {
          if (sheetRef.current && !sheetRef.current.contains(e.target as Node)) {
            closeDrawer();
          }
        }}
        className="mwg-drawer lg:hidden"
      >
        <div ref={scrollerRef} className="mwg-drawer-scroller">
          <nav ref={sheetRef} className="mwg-drawer-sheet">
            <div className="flex items-center justify-between border-b border-border px-4 py-3.5">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-primary" />
                <span className="text-sm font-bold">SkillBridge AI</span>
              </div>
              <button
                type="button"
                autoFocus
                aria-label="Close navigation menu"
                onClick={closeDrawer}
                className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex flex-col justify-between">
              {renderNavList()}
              <div className="border-t border-border p-3">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onLogout}
                  className="w-full justify-start text-muted-foreground"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Sign Out</span>
                </Button>
              </div>
            </div>
          </nav>
        </div>
      </dialog>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 border-b border-border bg-card/90 backdrop-blur">
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <div className="flex items-center gap-3">
              <button
                type="button"
                aria-label="Open navigation menu"
                aria-expanded={drawerOpen}
                onClick={openDrawer}
                className="rounded-lg border border-border p-2 text-foreground hover:bg-muted lg:hidden"
              >
                <Menu className="h-4 w-4" />
              </button>
              <div>
                <h1 className="text-base font-bold tracking-tight sm:text-lg">
                  {NAV_ITEMS.find((i) => i.id === activeSection)?.label || "Overview"}
                </h1>
                <p className="hidden text-xs text-muted-foreground sm:block">
                  {data.user?.profile?.headline || "Personal AI Career Mentor & Automation Hub"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
              {/* Target Career Role Quick Switcher */}
              <div className="hidden items-center gap-2 md:flex">
                <label htmlFor="header-role-select" className="text-xs text-muted-foreground">
                  Target Role:
                </label>
                <select
                  id="header-role-select"
                  disabled={switchingRole}
                  value={currentTargetId}
                  onChange={async (e) => {
                    setSwitchingRole(true);
                    try {
                      await onTargetRoleChange(e.target.value);
                    } finally {
                      setSwitchingRole(false);
                    }
                  }}
                  className="h-8 rounded-lg border border-input bg-background px-2.5 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {data.allRoles.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.title}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={() => onNavigate("settings")}
                title={`AI Engine: ${data.aiStatus.activeModel}`}
                className="hidden items-center gap-1.5 rounded-full border border-border bg-muted/50 px-2.5 py-1 text-xs font-medium text-muted-foreground hover:text-foreground sm:inline-flex"
              >
                <Cpu className="h-3.5 w-3.5 text-primary" />
                <span>{data.aiStatus.geminiConfigured ? data.aiStatus.configuredGeminiModel : "Hybrid NLP + RAG"}</span>
              </button>

              <button
                type="button"
                onClick={toggleTheme}
                aria-label="Toggle light or dark color scheme"
                className="rounded-lg border border-border p-2 text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>

              <button
                type="button"
                onClick={() => onNavigate("notifications")}
                aria-label="View notifications"
                className="relative rounded-lg border border-border p-2 text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <Bell className="h-4 w-4" />
                {data.unreadNotificationCount > 0 ? (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">
                    {data.unreadNotificationCount}
                  </span>
                ) : null}
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6">
          <div className="mx-auto max-w-7xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
