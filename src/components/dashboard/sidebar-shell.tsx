"use client";

import * as React from "react";
import { Menu, X, Bell, LogOut, Cpu } from "lucide-react";
import { DashboardPayload, DashboardSectionId } from "@/types/dashboard";
import { cn } from "@/lib/utils";

interface SidebarShellProps {
  data: DashboardPayload;
  activeSection: DashboardSectionId;
  onNavigate: (section: DashboardSectionId) => void;
  onTargetRoleChange: (roleId: string) => Promise<void>;
  onLogout: () => Promise<void>;
  children: React.ReactNode;
}

interface SidebarGroup {
  heading: string;
  items: Array<{ id: DashboardSectionId; emoji: string; label: string }>;
}

const SIDEBAR_GROUPS: SidebarGroup[] = [
  {
    heading: "START",
    items: [{ id: "home", emoji: "🏠", label: "Home" }],
  },
  {
    heading: "MILESTONE WORKFLOW",
    items: [
      { id: "m1", emoji: "📂", label: "1. Data Ingestion" },
      { id: "m2", emoji: "🧠", label: "2. Skill Extraction" },
      { id: "m3", emoji: "📊", label: "3. Gap Analysis" },
      { id: "m4", emoji: "📈", label: "4. Report & Dashboard" },
    ],
  },
  {
    heading: "CAREER SUPERPOWERS",
    items: [
      { id: "resume-builder", emoji: "📝", label: "AI Resume Builder" },
      { id: "ats", emoji: "🎯", label: "ATS Score Checker" },
    ],
  },
  {
    heading: "PORTALS & AI MENTOR",
    items: [
      { id: "student-hub", emoji: "🎓", label: "Student Dashboard" },
      { id: "hr-portal", emoji: "👥", label: "Recruiter HR Portal" },
      { id: "assistant", emoji: "🤖", label: "AI Career Mentor Chat" },
      { id: "skills", emoji: "🛡️", label: "My Skills & Quizzes" },
      { id: "roadmap", emoji: "🗺️", label: "Adaptive Roadmap" },
      { id: "progress", emoji: "⚡", label: "Automations & Progress" },
      { id: "settings", emoji: "⚙️", label: "Profile & Gemini Config" },
    ],
  },
  {
    heading: "SUPPORT",
    items: [
      { id: "feedback", emoji: "💬", label: "Feedback" },
      { id: "contact", emoji: "📞", label: "Contact Us" },
    ],
  },
];

export function SkillGapLogoMark() {
  return (
    <svg
      width="35"
      height="35"
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0 drop-shadow-[0_0_12px_rgba(59,130,246,0.65)]"
    >
      <defs>
        <linearGradient id="sgShieldGrad" x1="4" y1="4" x2="36" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#22D3EE" />
          <stop offset="100%" stopColor="#3B82F6" />
        </linearGradient>
      </defs>
      <path
        d="M20 3L34 9.5V20.5C34 29.1 28.1 35.4 20 38C11.9 35.4 6 29.1 6 20.5V9.5L20 3Z"
        stroke="url(#sgShieldGrad)"
        strokeWidth="2.6"
        fill="rgba(15,23,42,0.9)"
      />
      <path
        d="M21.8 11L13.5 21.5H19.5L18.2 29L26.5 18.5H20.5L21.8 11Z"
        fill="url(#sgShieldGrad)"
      />
    </svg>
  );
}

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

  void onTargetRoleChange;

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

  const initials = (data.user?.fullName || "SG")
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="min-h-screen bg-[#020617] text-slate-100">
      {/* SkillGapAI Floating Top Glass Navbar */}
      <header className="sticky top-0 z-40 h-[70px] w-full border-b border-white/10 bg-[#0f172a]/95 px-4 shadow-[0_4px_20px_rgba(0,0,0,0.45)] backdrop-blur-md sm:px-8">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-3">
          {/* Left: Hamburger + Glowing Lightning Shield + SkillGapAI */}
          <div className="flex items-center gap-3.5">
            <button
              type="button"
              aria-label="Open navigation menu"
              aria-expanded={drawerOpen}
              onClick={openDrawer}
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-slate-200 transition-all hover:border-[#3b82f6] hover:bg-[#3b82f6] hover:text-white"
            >
              <Menu className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate("home")}
              className="flex items-center gap-2.5 text-left focus-visible:outline-none"
            >
              <SkillGapLogoMark />
              <span className="text-lg font-extrabold tracking-wider text-white sm:text-xl">
                SkillGapAI
              </span>
            </button>
          </div>

          {/* Right: Pill Nav Items matching skill-gap-ai.streamlit.app + AI & Notifications */}
          <div className="flex items-center gap-2 sm:gap-2.5">
            {(
              [
                { id: "home", label: "Home" },
                { id: "m1", label: "Ingestion" },
                { id: "resume-builder", label: "Resume AI" },
                { id: "ats", label: "ATS Checker" },
                { id: "feedback", label: "Feedback" },
                { id: "contact", label: "Contact" },
              ] as Array<{ id: DashboardSectionId; label: string }>
            ).map((nav) => {
              const isActive = activeSection === nav.id;
              return (
                <button
                  key={nav.id}
                  type="button"
                  onClick={() => onNavigate(nav.id)}
                  className={cn(
                    "hidden rounded-lg border px-4 py-1.5 text-xs font-semibold transition-all md:inline-flex",
                    nav.id === "home" || nav.id === "feedback" || nav.id === "contact"
                      ? "sm:inline-flex"
                      : "lg:inline-flex",
                    isActive
                      ? "border-[#3b82f6] bg-[#3b82f6] text-white shadow-[0_4px_12px_rgba(59,130,246,0.35)]"
                      : "border-white/10 bg-white/5 text-slate-200 hover:-translate-y-0.5 hover:border-[#3b82f6] hover:bg-[#3b82f6] hover:text-white"
                  )}
                >
                  {nav.label}
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => onNavigate("settings")}
              title={`Active AI: ${data.aiStatus.activeModel}`}
              className="hidden items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-300 xl:inline-flex"
            >
              <Cpu className="h-3.5 w-3.5" />
              <span>{data.aiStatus.geminiConfigured ? data.aiStatus.activeModel : "RAG Ready"}</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate("notifications")}
              aria-label="Notifications"
              className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-slate-200 hover:border-[#3b82f6] hover:text-white"
            >
              <Bell className="h-4 w-4" />
              {data.unreadNotificationCount > 0 ? (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#3b82f6] px-1 text-[10px] font-bold text-white">
                  {data.unreadNotificationCount}
                </span>
              ) : null}
            </button>
          </div>
        </div>
      </header>

      {/* Off-Canvas 340px SkillGapAI Sidebar Drawer (Accessible on BOTH Desktop & Mobile via ☰) */}
      <dialog
        ref={drawerRef}
        aria-label="SkillGapAI navigation drawer"
        onClick={(e) => {
          if (sheetRef.current && !sheetRef.current.contains(e.target as Node)) {
            closeDrawer();
          }
        }}
        className="mwg-drawer"
      >
        <div ref={scrollerRef} className="mwg-drawer-scroller">
          <nav ref={sheetRef} className="mwg-drawer-sheet">
            {/* User Profile Header Block */}
            <div className="border-b border-white/10 p-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <SkillGapLogoMark />
                  <span className="text-base font-extrabold tracking-wider text-white">
                    SkillGapAI
                  </span>
                </div>
                <button
                  type="button"
                  autoFocus
                  aria-label="Close navigation menu"
                  onClick={closeDrawer}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-4 flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 p-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-cyan-400 text-sm font-extrabold text-white">
                  {initials}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-bold text-white">
                    {data.user?.fullName || "Candidate"}
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    <span className="text-emerald-400">Pro AI Plan</span>
                    <span>•</span>
                    <span>{data.latestReport?.careerReadinessScore ?? 0}% Ready</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Grouped Navigation Links */}
            <div className="space-y-5 overflow-y-auto px-4 py-4">
              {SIDEBAR_GROUPS.map((group) => (
                <div key={group.heading}>
                  <div className="mb-2 px-2 text-[11px] font-extrabold tracking-widest text-slate-400">
                    {group.heading}
                  </div>
                  <ul className="space-y-1">
                    {group.items.map((item) => {
                      const active = activeSection === item.id;
                      return (
                        <li key={item.id}>
                          <button
                            type="button"
                            onClick={() => handleSelectNav(item.id)}
                            aria-current={active ? "page" : undefined}
                            className={cn(
                              "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-all",
                              active
                                ? "bg-[#3b82f6] text-white shadow-[0_6px_18px_rgba(59,130,246,0.4)]"
                                : "text-slate-300 hover:bg-white/8 hover:text-white"
                            )}
                          >
                            <span aria-hidden="true" className="text-base">
                              {item.emoji}
                            </span>
                            <span>{item.label}</span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>

            {/* System Status & Sign Out Footer */}
            <div className="border-t border-white/10 p-4 text-xs">
              <div className="mb-3 flex items-center justify-between rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-3 py-2">
                <span className="flex items-center gap-2 font-semibold text-emerald-300">
                  <span className="h-2 w-2 rounded-full bg-emerald-400" />
                  All Systems Normal
                </span>
                <span className="text-slate-400">v2.0 (Stable)</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">© 2026 SkillGapAI Inc.</span>
                <button
                  type="button"
                  onClick={onLogout}
                  className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 font-semibold text-slate-400 hover:bg-rose-500/15 hover:text-rose-400"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          </nav>
        </div>
      </dialog>

      {/* Main Page Viewport */}
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">{children}</main>
    </div>
  );
}
