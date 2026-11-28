import { notFound } from "next/navigation";
import { PATH_TO_SECTION } from "@/lib/routes";
import { SkillGapPlatformShell } from "@/components/skillgap/platform-shell";

interface CatchAllPageProps {
  params: Promise<{ slug?: string[] }>;
}

export default async function SkillGapRoutePage({ params }: CatchAllPageProps) {
  const resolved = await params;
  const pathname = resolved.slug && resolved.slug.length > 0 ? `/${resolved.slug.join("/")}` : "/";
  const section = PATH_TO_SECTION[pathname];

  if (!section) {
    notFound();
  }

  return <SkillGapPlatformShell initialSection={section} />;
}
