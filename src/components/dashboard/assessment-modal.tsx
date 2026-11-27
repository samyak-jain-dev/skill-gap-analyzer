"use client";

import * as React from "react";
import { CheckCircle2, XCircle, Sparkles, Award } from "lucide-react";
import { AssessmentDTO } from "@/types/dashboard";
import { ModalDialog } from "@/components/ui/modal-dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface AssessmentModalProps {
  open: boolean;
  skillId: string | null;
  skillName: string;
  onClose: () => void;
  onCompleted: () => Promise<void>;
}

export function AssessmentModal({
  open,
  skillId,
  skillName,
  onClose,
  onCompleted,
}: AssessmentModalProps) {
  const [difficulty, setDifficulty] = React.useState<"BEGINNER" | "INTERMEDIATE" | "ADVANCED">(
    "INTERMEDIATE"
  );
  const [loading, setLoading] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [activeAssessment, setActiveAssessment] = React.useState<AssessmentDTO | null>(null);
  const [engineUsed, setEngineUsed] = React.useState("");
  const [answers, setAnswers] = React.useState<Record<number, number>>({});
  const [result, setResult] = React.useState<{
    scorePercent: number;
    passed: boolean;
    awardedLevel: number;
    weakTopics: string[];
    feedback: string;
    questionBreakdown: Array<{
      id: string;
      topic: string;
      selectedIndex: number;
      correctIndex: number;
      isCorrect: boolean;
      explanation: string;
    }>;
  } | null>(null);

  React.useEffect(() => {
    if (!open) {
      setActiveAssessment(null);
      setAnswers({});
      setResult(null);
    }
  }, [open, skillId]);

  const startQuiz = async () => {
    if (!skillId) return;
    setLoading(true);
    setResult(null);
    setAnswers({});
    try {
      const res = await fetch("/api/v1/assessments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "start",
          skillId,
          difficulty,
          assessmentType: "QUIZ",
        }),
      });
      const json = await res.json();
      if (res.ok) {
        setActiveAssessment(json.assessment);
        setEngineUsed(json.engineUsed || "");
      }
    } finally {
      setLoading(false);
    }
  };

  const submitQuiz = async () => {
    if (!activeAssessment) return;
    setSubmitting(true);
    try {
      const selectedIndices = activeAssessment.questions.map((_, idx) => answers[idx] ?? -1);
      const res = await fetch("/api/v1/assessments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "submit",
          assessmentId: activeAssessment.id,
          selectedIndices,
        }),
      });
      const json = await res.json();
      if (res.ok) {
        setResult(json.evaluation);
        await onCompleted();
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title={`AI Skill Verification: ${skillName || "Skill Assessment"}`}
      description="Pass with ≥70% to convert self-reported proficiency into Assessment-Verified competency and automatically adapt your Learning Roadmap."
      lightDismiss={!submitting}
    >
      {!activeAssessment ? (
        <div className="space-y-4">
          <div>
            <label htmlFor="quiz-difficulty" className="mb-1.5 block text-sm font-medium">
              Select Assessment Difficulty
            </label>
            <select
              id="quiz-difficulty"
              value={difficulty}
              onChange={(e) =>
                setDifficulty(e.target.value as "BEGINNER" | "INTERMEDIATE" | "ADVANCED")
              }
              className="flex h-10 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
            >
              <option value="BEGINNER">Beginner (Awards up to Verified Level 2/4)</option>
              <option value="INTERMEDIATE">Intermediate (Awards up to Verified Level 3/4)</option>
              <option value="ADVANCED">Advanced (Awards up to Verified Level 4/4 Expert)</option>
            </select>
          </div>
          <div className="rounded-xl border border-border bg-muted/40 p-4 text-xs text-muted-foreground">
            <p className="font-semibold text-foreground">How Automation 4 Uses Your Result:</p>
            <ul className="mt-1.5 list-disc space-y-1 pl-4">
              <li>
                <strong>Score ≥ 70%:</strong> Marks {skillName} as{" "}
                <em>Assessment-Verified</em>, lifts the 25% unverified score cap, and recalculates
                Career Readiness.
              </li>
              <li>
                <strong>Score &lt; 70%:</strong> Diagnoses exact weak subtopics and automatically
                injects a targeted reinforcement exercise into your active roadmap.
              </li>
            </ul>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button onClick={startQuiz} disabled={loading}>
              <Sparkles className="h-4 w-4" />
              <span>{loading ? "Generating Questions..." : "Start 4-Question Verification"}</span>
            </Button>
          </div>
        </div>
      ) : result ? (
        <div className="space-y-4">
          <div
            className={`rounded-xl border p-4 ${
              result.passed
                ? "border-emerald-500/40 bg-emerald-500/10"
                : "border-amber-500/40 bg-amber-500/10"
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-base font-bold">
                {result.passed ? (
                  <Award className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <XCircle className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                )}
                <span>
                  {result.passed ? "Verification Passed!" : "Reinforcement Recommended"} (
                  {result.scorePercent}%)
                </span>
              </div>
              <Badge variant={result.passed ? "success" : "warning"}>
                {result.passed ? `Verified Level ${result.awardedLevel}/4` : "Roadmap Adapted"}
              </Badge>
            </div>
            <p className="mt-2 text-sm">{result.feedback}</p>
          </div>

          <div className="space-y-3">
            {result.questionBreakdown.map((item, idx) => {
              const q = activeAssessment.questions[idx];
              return (
                <div key={item.id} className="rounded-lg border border-border p-3 text-xs">
                  <div className="flex items-center justify-between font-semibold">
                    <span>
                      Q{idx + 1}. {item.topic}
                    </span>
                    {item.isCorrect ? (
                      <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Correct
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-destructive">
                        <XCircle className="h-3.5 w-3.5" /> Review Needed
                      </span>
                    )}
                  </div>
                  {q ? <p className="mt-1 text-foreground">{q.prompt}</p> : null}
                  <p className="mt-1.5 text-muted-foreground">{item.explanation}</p>
                </div>
              );
            })}
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setActiveAssessment(null)}>
              Try Another Difficulty
            </Button>
            <Button onClick={onClose}>Done</Button>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>{activeAssessment.title}</span>
            <span>Generator: {engineUsed}</span>
          </div>

          {activeAssessment.questions.map((q, qIdx) => (
            <div key={q.id} className="space-y-2.5 rounded-xl border border-border p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wide text-primary">
                  Question {qIdx + 1} • {q.topic}
                </span>
              </div>
              <p className="text-sm font-medium text-foreground">{q.prompt}</p>
              {q.codeSnippet ? (
                <pre className="overflow-x-auto rounded-lg bg-slate-950 p-3 text-xs text-slate-100">
                  <code>{q.codeSnippet}</code>
                </pre>
              ) : null}
              <div className="space-y-2 pt-1">
                {q.options.map((opt, oIdx) => {
                  const checked = answers[qIdx] === oIdx;
                  return (
                    <label
                      key={oIdx}
                      className={`flex cursor-pointer items-start gap-2.5 rounded-lg border p-2.5 text-xs transition-colors ${
                        checked
                          ? "border-primary bg-primary/10 font-medium text-foreground"
                          : "border-border hover:bg-muted/50"
                      }`}
                    >
                      <input
                        type="radio"
                        name={`q-${q.id}`}
                        checked={checked}
                        onChange={() => setAnswers((prev) => ({ ...prev, [qIdx]: oIdx }))}
                        className="mt-0.5"
                      />
                      <span>{opt}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          ))}

          <div className="flex items-center justify-between">
            <span className="text-xs text-muted-foreground">
              Answered {Object.keys(answers).length} of {activeAssessment.questions.length}
            </span>
            <div className="flex gap-2">
              <Button variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button
                onClick={submitQuiz}
                disabled={
                  submitting || Object.keys(answers).length < activeAssessment.questions.length
                }
              >
                {submitting ? "Evaluating & Adapting Roadmap..." : "Submit Answers"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </ModalDialog>
  );
}
