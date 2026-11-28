"use client";

import * as React from "react";
import { Bot, Send, Trash2, ExternalLink, Sparkles, User } from "lucide-react";
import { ChatMessageDTO, DashboardPayload } from "@/types/dashboard";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { MarkdownRenderer } from "@/components/ui/markdown-renderer";

interface MentorChatSectionProps {
  data: DashboardPayload;
  onRefresh: () => Promise<void>;
}

const STARTER_PROMPTS = [
  "What skills am I missing to become a software engineer?",
  "What should I learn next?",
  "Why is my TypeScript skill insufficient?",
  "Can you create a 30-day learning plan?",
  "Which projects should I build for my resume?",
  "Am I ready to apply for this internship?",
  "How can I improve my job compatibility score?",
];

export function MentorChatSection({ data, onRefresh }: MentorChatSectionProps) {
  const [messages, setMessages] = React.useState<ChatMessageDTO[]>(data.chatHistory || []);
  const [prompt, setPrompt] = React.useState("");
  const [sending, setSending] = React.useState(false);
  const bottomRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    setMessages(data.chatHistory || []);
  }, [data.chatHistory]);

  React.useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages.length]);

  const sendQuestion = async (questionText: string) => {
    const q = questionText.trim();
    if (!q || sending) return;
    setSending(true);
    setPrompt("");

    const optimisticUser: ChatMessageDTO = {
      id: `temp-${Date.now()}`,
      role: "USER",
      content: q,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimisticUser]);

    try {
      const res = await fetch("/api/v1/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: q }),
      });
      const json = await res.json();
      if (res.ok && json.message) {
        setMessages((prev) => [...prev, json.message]);
        await onRefresh();
      }
    } finally {
      setSending(false);
    }
  };

  const handleClear = async () => {
    await fetch("/api/v1/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "clear" }),
    });
    setMessages([]);
    await onRefresh();
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Main Chat Conversation */}
      <Card className="flex h-[calc(100vh-11.5rem)] min-h-[540px] flex-col lg:col-span-8">
        <CardHeader className="flex flex-row items-center justify-between border-b border-border pb-3">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Bot className="h-5 w-5 text-primary" />
              <span>AI Career Mentor</span>
            </CardTitle>
            <CardDescription className="mt-0.5">
              Grounded in your {Math.round(data.latestReport?.careerReadinessScore ?? 0)}% readiness
              score, {data.userSkills.length} profile skills, and{" "}
              {data.latestReport?.careerRole.title || "target role"} requirements
            </CardDescription>
          </div>
          {messages.length > 0 ? (
            <Button variant="ghost" size="sm" onClick={handleClear}>
              <Trash2 className="h-4 w-4" />
              <span>Clear</span>
            </Button>
          ) : null}
        </CardHeader>

        <CardContent className="flex flex-1 flex-col overflow-hidden p-0">
          <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
            {messages.length === 0 ? (
              <div className="space-y-4 py-6 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                  <Sparkles className="h-6 w-6" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-base font-bold">
                    Ask anything about your skill gaps &amp; next career steps
                  </h3>
                  <p className="mx-auto max-w-md text-xs text-muted-foreground">
                    Every answer uses your verified and self-reported skills, priority gaps, and
                    current weekly study plan.
                  </p>
                </div>
              </div>
            ) : null}

            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex gap-3 ${msg.role === "USER" ? "justify-end" : "justify-start"}`}
              >
                {msg.role === "ASSISTANT" ? (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                    <Bot className="h-4 w-4" />
                  </div>
                ) : null}

                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 ${
                    msg.role === "USER"
                      ? "bg-primary text-primary-foreground"
                      : "border border-border bg-muted/40 text-foreground"
                  }`}
                >
                  {msg.role === "USER" ? (
                    <p className="text-sm">{msg.content}</p>
                  ) : (
                    <>
                      <MarkdownRenderer content={msg.content} />
                      {msg.citations && msg.citations.length > 0 ? (
                        <div className="mt-3 flex flex-wrap gap-1.5 border-t border-border pt-2">
                          {msg.citations.map((c, idx) => (
                            <a
                              key={idx}
                              href={c.url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 rounded-md bg-background px-2 py-0.5 text-[11px] font-medium text-primary hover:underline"
                            >
                              <span>{c.title}</span>
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          ))}
                        </div>
                      ) : null}
                    </>
                  )}
                </div>

                {msg.role === "USER" ? (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
                    <User className="h-4 w-4" />
                  </div>
                ) : null}
              </div>
            ))}

            {sending ? (
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Bot className="h-4 w-4 animate-pulse text-primary" />
                <span>Reviewing your skill profile and learning roadmap...</span>
              </div>
            ) : null}
            <div ref={bottomRef} />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendQuestion(prompt);
            }}
            className="flex items-center gap-2 border-t border-border bg-card p-3 sm:p-4"
          >
            <Input
              aria-label="Ask AI Career Mentor"
              placeholder="Ask about missing skills, 30-day plans, projects, or role readiness..."
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              disabled={sending}
              enterKeyHint="send"
            />
            <Button type="submit" disabled={sending || !prompt.trim()}>
              <Send className="h-4 w-4" />
              <span className="hidden sm:inline">Send</span>
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Suggested Prompts & Profile Summary */}
      <div className="space-y-4 lg:col-span-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">Suggested Questions</CardTitle>
            <CardDescription className="text-xs">
              Click any prompt to ask based on your current profile
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {STARTER_PROMPTS.map((sp) => (
              <button
                key={sp}
                type="button"
                disabled={sending}
                onClick={() => void sendQuestion(sp)}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-left text-xs font-medium text-foreground transition-colors hover:border-primary/50 hover:bg-accent"
              >
                {sp}
              </button>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Active Profile Context</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs text-muted-foreground">
            <div className="flex justify-between gap-2">
              <span>Target Role:</span>
              <span className="text-right font-semibold text-foreground">
                {data.latestReport?.careerRole.title || "Not selected"}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Readiness / Skill Match:</span>
              <span className="font-semibold text-primary">
                {Math.round(data.latestReport?.careerReadinessScore ?? 0)}% /{" "}
                {Math.round(data.latestReport?.skillMatchPercent ?? 0)}%
              </span>
            </div>
            <div className="flex justify-between">
              <span>Missing Essential Skills:</span>
              <Badge variant="destructive">
                {data.latestReport?.missingCriticalSkills?.length ?? 0}
              </Badge>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
