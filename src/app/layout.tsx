import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SkillBridge AI — Intelligent Skill Gap Analyzer & Career Automation",
  description:
    "AI-powered Skill Gap Analyzer, Resume Intelligence, Job Description Compatibility Engine, and Self-Adapting Career Roadmaps.",
};

// Modern Web Guidance (`dark-mode`): Emit <meta name="color-scheme" content="light dark"> in <head>
export const viewport: Viewport = {
  colorScheme: "light dark",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen bg-background font-sans text-foreground">
        {children}
      </body>
    </html>
  );
}
