import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ensureSessionUser, getDb } from "@/lib/db";
import {
  findKnownAccountFromRequest,
  getSessionFromRequest,
  setSessionCookie,
  signSessionToken,
  upsertKnownAccountCookie,
} from "@/lib/auth";
import { executeSkillGapAutomation } from "@/lib/automation-engine";

const profileUpdateSchema = z.object({
  fullName: z.string().trim().min(2).max(100).optional(),
  workspaceRole: z.enum(["USER", "RECRUITER"]).optional(),
  headline: z.string().trim().max(160).optional(),
  bio: z.string().trim().max(1200).optional(),
  location: z.string().trim().max(100).optional(),
  currentRole: z.string().trim().max(100).optional(),
  yearsExperience: z.number().min(0).max(50).optional(),
  careerStage: z.enum(["STUDENT", "FRESHER", "JOB_SEEKER", "PROFESSIONAL"]).optional(),
  targetRoleId: z.string().optional().nullable(),
  weeklyStudyHours: z.number().int().min(2).max(60).optional(),
  preferredLearningStyle: z.string().max(60).optional(),
  careerGoals: z.string().max(1200).optional(),
  githubUrl: z.string().max(240).optional(),
  linkedinUrl: z.string().max(240).optional(),
  portfolioUrl: z.string().max(240).optional(),
  interests: z.array(z.string().max(60)).max(20).optional(),
  education: z.array(z.record(z.unknown())).max(10).optional(),
  experience: z.array(z.record(z.unknown())).max(15).optional(),
  projects: z.array(z.record(z.unknown())).max(20).optional(),
  certifications: z.array(z.record(z.unknown())).max(20).optional(),
  inactivityReminders: z.boolean().optional(),
  emailNotifications: z.boolean().optional(),
});

export async function PUT(req: NextRequest) {
  try {
    const session = await getSessionFromRequest(req);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const parsed = profileUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid profile payload" },
        { status: 400 }
      );
    }

    const prisma = await getDb();
    const userId = await ensureSessionUser(prisma, session);
    const existingProfile = await prisma.userProfile.findUnique({
      where: { userId },
      include: { targetRole: true },
    });

    const roleChanged =
      parsed.data.targetRoleId !== undefined &&
      parsed.data.targetRoleId !== existingProfile?.targetRoleId;
    const hoursChanged =
      parsed.data.weeklyStudyHours !== undefined &&
      parsed.data.weeklyStudyHours !== existingProfile?.weeklyStudyHours;

    const {
      fullName,
      workspaceRole,
      inactivityReminders,
      emailNotifications,
      ...profileFields
    } = parsed.data;

    if (
      fullName !== undefined ||
      workspaceRole !== undefined ||
      inactivityReminders !== undefined ||
      emailNotifications !== undefined
    ) {
      const updatedUser = await prisma.user.update({
        where: { id: userId },
        data: {
          ...(fullName !== undefined ? { fullName } : {}),
          ...(workspaceRole !== undefined ? { role: workspaceRole } : {}),
          ...(inactivityReminders !== undefined ? { inactivityReminders } : {}),
          ...(emailNotifications !== undefined ? { emailNotifications } : {}),
          lastActiveAt: new Date(),
        },
      });

      if (workspaceRole !== undefined || fullName !== undefined) {
        const refreshedToken = await signSessionToken({
          userId: updatedUser.id,
          email: updatedUser.email,
          fullName: updatedUser.fullName,
          role: updatedUser.role,
          careerStage:
            profileFields.careerStage ||
            existingProfile?.careerStage ||
            session.careerStage,
          targetRoleSlug:
            existingProfile?.targetRole?.slug || session.targetRoleSlug,
        });
        await setSessionCookie(refreshedToken);

        const known = await findKnownAccountFromRequest(req, updatedUser.email);
        if (known) {
          await upsertKnownAccountCookie(
            {
              ...known,
              fullName: updatedUser.fullName,
              role: updatedUser.role,
            },
            req
          );
        }
      }
    }

    // Fast path when only switching workspace role (Candidate <-> Recruiter)
    if (workspaceRole !== undefined && Object.keys(profileFields).length === 0) {
      return NextResponse.json({ role: workspaceRole });
    }

    const updatedProfile = await prisma.userProfile.upsert({
      where: { userId },
      create: {
        userId,
        headline: profileFields.headline || "",
        bio: profileFields.bio || "",
        location: profileFields.location || "",
        currentRole: profileFields.currentRole || "",
        yearsExperience: profileFields.yearsExperience ?? 0,
        careerStage: profileFields.careerStage || "FRESHER",
        targetRoleId: profileFields.targetRoleId || null,
        weeklyStudyHours: profileFields.weeklyStudyHours ?? 10,
        preferredLearningStyle: profileFields.preferredLearningStyle || "PROJECT_BASED",
        careerGoals: profileFields.careerGoals || "",
        githubUrl: profileFields.githubUrl || "",
        linkedinUrl: profileFields.linkedinUrl || "",
        portfolioUrl: profileFields.portfolioUrl || "",
        interests: (profileFields.interests || []) as object,
        education: (profileFields.education || []) as object,
        experience: (profileFields.experience || []) as object,
        projects: (profileFields.projects || []) as object,
        certifications: (profileFields.certifications || []) as object,
      },
      update: {
        ...(profileFields.headline !== undefined ? { headline: profileFields.headline } : {}),
        ...(profileFields.bio !== undefined ? { bio: profileFields.bio } : {}),
        ...(profileFields.location !== undefined ? { location: profileFields.location } : {}),
        ...(profileFields.currentRole !== undefined ? { currentRole: profileFields.currentRole } : {}),
        ...(profileFields.yearsExperience !== undefined ? { yearsExperience: profileFields.yearsExperience } : {}),
        ...(profileFields.careerStage !== undefined ? { careerStage: profileFields.careerStage } : {}),
        ...(profileFields.targetRoleId !== undefined ? { targetRoleId: profileFields.targetRoleId } : {}),
        ...(profileFields.weeklyStudyHours !== undefined ? { weeklyStudyHours: profileFields.weeklyStudyHours } : {}),
        ...(profileFields.preferredLearningStyle !== undefined ? { preferredLearningStyle: profileFields.preferredLearningStyle } : {}),
        ...(profileFields.careerGoals !== undefined ? { careerGoals: profileFields.careerGoals } : {}),
        ...(profileFields.githubUrl !== undefined ? { githubUrl: profileFields.githubUrl } : {}),
        ...(profileFields.linkedinUrl !== undefined ? { linkedinUrl: profileFields.linkedinUrl } : {}),
        ...(profileFields.portfolioUrl !== undefined ? { portfolioUrl: profileFields.portfolioUrl } : {}),
        ...(profileFields.interests !== undefined ? { interests: profileFields.interests as object } : {}),
        ...(profileFields.education !== undefined ? { education: profileFields.education as object } : {}),
        ...(profileFields.experience !== undefined ? { experience: profileFields.experience as object } : {}),
        ...(profileFields.projects !== undefined ? { projects: profileFields.projects as object } : {}),
        ...(profileFields.certifications !== undefined ? { certifications: profileFields.certifications as object } : {}),
      },
      include: { targetRole: true },
    });

    if (roleChanged && updatedProfile.targetRole) {
      const refreshedToken = await signSessionToken({
        userId,
        email: session.email,
        fullName: fullName || session.fullName,
        role: workspaceRole || session.role,
        careerStage: updatedProfile.careerStage,
        targetRoleSlug: updatedProfile.targetRole.slug,
      });
      await setSessionCookie(refreshedToken);
    }

    const report = await executeSkillGapAutomation({
      prisma,
      userId,
      triggerSource: roleChanged ? "CAREER_GOAL_CHANGED" : "PROFILE_UPDATED",
      regenerateRoadmap: roleChanged || hoursChanged,
    });

    if (roleChanged && updatedProfile.targetRole) {
      await prisma.notification.create({
        data: {
          userId,
          type: "ROADMAP_UPDATED",
          title: `Roadmap Adapted to ${updatedProfile.targetRole.title}`,
          message: `Your target role changed to ${updatedProfile.targetRole.title}. Skill-Match (${report?.skillMatchPercent ?? 0}%) and weekly tasks were updated.`,
          severity: "INFO",
          actionUrl: "/roadmap",
          actionLabel: "View New Roadmap",
        },
      });
    }

    return NextResponse.json({ profile: updatedProfile, report });
  } catch (err) {
    console.error("[PUT /api/v1/profile]", err);
    return NextResponse.json({ error: "Failed to update profile" }, { status: 500 });
  }
}
