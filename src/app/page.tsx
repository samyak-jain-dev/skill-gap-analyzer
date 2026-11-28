"use client";

import * as React from "react";
import { AtsAuditResult, DashboardPayload, DashboardSectionId } from "@/types/dashboard";
import { AuthLanding } from "@/components/auth/auth-landing";
import { SidebarShell } from "@/components/dashboard/sidebar-shell";
import { SkillGapHomeGateway } from "@/components/skillgap/home-gateway";
import { MilestonesWorkflow } from "@/components/skillgap/milestones-workflow";
import { AtsCheckerSection } from "@/components/skillgap/ats-checker-section";
import { ResumeBuilderSection } from "@/components/skillgap/resume-builder-section";
import {
  StudentWorkstationSection,
  HrCommandCenterSection,
} from "@/components/skillgap/student-hr-portals";
import { FeedbackSection, ContactSection } from "@/components/skillgap/support-pages";
import { OverviewSection } from "@/components/dashboard/overview-section";
import { SkillsResumeSection } from "@/components/dashboard/skills-resume-section";
import { GapAnalysisSection } from "@/components/dashboard/gap-analysis-section";
import { RecommendationsSection } from "@/components/dashboard/recommendations-section";
import { RoadmapSection } from "@/components/dashboard/roadmap-section";
import { MentorChatSection } from "@/components/dashboard/mentor-chat-section";
import { JDAnalyzerSection } from "@/components/dashboard/jd-analyzer-section";
import { ProgressSection } from "@/components/dashboard/progress-section";
import { NotificationsSection } from "@/components/dashboard/notifications-section";
import { ProfileSettingsSection } from "@/components/dashboard/profile-settings-section";
import { AssessmentModal } from "@/components/dashboard/assessment-modal";

const VALID_SECTIONS = new Set<DashboardSectionId>([
  "home",
  "m1",
  "m2",
  "m3",
  "m4",
  "ats",
  "resume-builder",
  "student-hub",
  "hr-portal",
  "feedback",
  "contact",
  "overview",
  "skills",
  "gap-analysis",
  "recommendations",
  "roadmap",
  "assistant",
  "jd-analyzer",
  "progress",
  "notifications",
  "settings",
]);

export default function SkillGapAiPlatform() {
  const [data, setData] = React.useState<DashboardPayload | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [activeSection, setActiveSection] = React.useState<DashboardSectionId>("home");
  const [quizSkillId, setQuizSkillId] = React.useState<string | null>(null);
  const [sharedAudit, setSharedAudit] = React.useState<AtsAuditResult | null>(null);

  const loadDashboard = React.useCallback(async () => {
    try {
      const res = await fetch("/api/v1/dashboard", { cache: "no-store" });
      const json = (await res.json()) as DashboardPayload;
      setData(json);
    } catch (err) {
      console.error("Failed to fetch dashboard:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const sec = params.get("section") as DashboardSectionId | null;
      if (sec && VALID_SECTIONS.has(sec)) {
        setActiveSection(sec);
      }
    }
    void loadDashboard();
  }, [loadDashboard]);

  const handleNavigate = React.useCallback((section: DashboardSectionId) => {
    setActiveSection(section);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("section", section);
      window.history.replaceState({}, "", url.toString());
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, []);

  const handleTargetRoleChange = async (roleId: string) => {
    await fetch("/api/v1/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ targetRoleId: roleId }),
    });
    await loadDashboard();
  };

  const handleLogout = async () => {
    await fetch("/api/v1/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "logout" }),
    });
    setActiveSection("home");
    await loadDashboard();
  };

  if (loading || !data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#020617] text-slate-100">
        <div className="space-y-3 text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-[#3b82f6] border-t-transparent" />
          <p className="text-sm font-semibold text-slate-400">
            Initializing SkillGapAI &amp; PostgreSQL Intelligence Engine...
          </p>
        </div>
      </div>
    );
  }

  if (!data.authenticated) {
    return (
      <AuthLanding
        roles={data.roles || []}
        onAuthenticated={(initialSection) => {
          if (initialSection) {
            handleNavigate(initialSection);
          }
          setLoading(true);
          void loadDashboard();
        }}
      />
    );
  }

  const quizSkillName =
    data.allSkills.find((s) => s.id === quizSkillId)?.name || "Skill Verification";

  return (
    <>
      <SidebarShell
        data={data}
        activeSection={activeSection}
        onNavigate={handleNavigate}
        onTargetRoleChange={handleTargetRoleChange}
        onLogout={handleLogout}
      >
        {activeSection === "home" ? (
          <SkillGapHomeGateway data={data} onNavigate={handleNavigate} />
        ) : null}

        {activeSection === "m1" ||
        activeSection === "m2" ||
        activeSection === "m3" ||
        activeSection === "m4" ? (
          <MilestonesWorkflow
            step={activeSection}
            data={data}
            sharedAudit={sharedAudit}
            onSharedAuditChange={setSharedAudit}
            onNavigate={handleNavigate}
            onRefresh={loadDashboard}
            onStartQuiz={(id) => setQuizSkillId(id)}
          />
        ) : null}

        {activeSection === "ats" ? (
          <AtsCheckerSection
            data={data}
            sharedAudit={sharedAudit}
            onSharedAuditChange={setSharedAudit}
            onNavigate={handleNavigate}
          />
        ) : null}

        {activeSection === "resume-builder" ? (
          <ResumeBuilderSection data={data} onNavigate={handleNavigate} />
        ) : null}

        {activeSection === "student-hub" ? (
          <StudentWorkstationSection
            data={data}
            onNavigate={handleNavigate}
            onRefresh={loadDashboard}
            onStartQuiz={(id) => setQuizSkillId(id)}
          />
        ) : null}

        {activeSection === "hr-portal" ? <HrCommandCenterSection /> : null}

        {activeSection === "feedback" ? <FeedbackSection data={data} /> : null}

        {activeSection === "contact" ? <ContactSection data={data} /> : null}

        {activeSection === "overview" ? (
          <OverviewSection
            data={data}
            onNavigate={handleNavigate}
            onStartQuiz={(id) => setQuizSkillId(id)}
          />
        ) : null}

        {activeSection === "skills" ? (
          <SkillsResumeSection
            data={data}
            onRefresh={loadDashboard}
            onStartQuiz={(id) => setQuizSkillId(id)}
          />
        ) : null}

        {activeSection === "gap-analysis" ? (
          <GapAnalysisSection
            data={data}
            onRefresh={loadDashboard}
            onStartQuiz={(id) => setQuizSkillId(id)}
          />
        ) : null}

        {activeSection === "recommendations" ? (
          <RecommendationsSection
            data={data}
            onSelectRole={async (roleId) => {
              await handleTargetRoleChange(roleId);
              handleNavigate("roadmap");
            }}
          />
        ) : null}

        {activeSection === "roadmap" ? (
          <RoadmapSection
            data={data}
            onRefresh={loadDashboard}
            onStartQuiz={(id) => setQuizSkillId(id)}
          />
        ) : null}

        {activeSection === "assistant" ? (
          <MentorChatSection data={data} onRefresh={loadDashboard} />
        ) : null}

        {activeSection === "jd-analyzer" ? (
          <JDAnalyzerSection data={data} onRefresh={loadDashboard} />
        ) : null}

        {activeSection === "progress" ? (
          <ProgressSection data={data} onRefresh={loadDashboard} />
        ) : null}

        {activeSection === "notifications" ? (
          <NotificationsSection
            data={data}
            onRefresh={loadDashboard}
            onNavigate={handleNavigate}
          />
        ) : null}

        {activeSection === "settings" ? (
          <ProfileSettingsSection data={data} onRefresh={loadDashboard} />
        ) : null}
      </SidebarShell>

      <AssessmentModal
        open={Boolean(quizSkillId)}
        skillId={quizSkillId}
        skillName={quizSkillName}
        onClose={() => setQuizSkillId(null)}
        onCompleted={loadDashboard}
      />
    </>
  );
}
