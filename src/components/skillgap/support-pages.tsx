"use client";

import * as React from "react";
import { CheckCircle2, Mail, MapPin, Phone, Send, Star } from "lucide-react";
import { DashboardPayload } from "@/types/dashboard";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";

const FEEDBACK_HIGHLIGHTS = [
  "AI Skill Gap Accuracy",
  "ATS Score Checker",
  "AI Resume Builder",
  "3D Dark Glass UI",
  "Adaptive Roadmap",
  "AI Career Mentor",
];

export function FeedbackSection({ data }: { data: DashboardPayload }) {
  const [satisfaction, setSatisfaction] = React.useState(9);
  const [category, setCategory] = React.useState("General Praise");
  const [highlights, setHighlights] = React.useState<string[]>([
    "AI Skill Gap Accuracy",
    "ATS Score Checker",
  ]);
  const [name, setName] = React.useState(data.user?.fullName || "");
  const [email, setEmail] = React.useState(data.user?.email || "");
  const [message, setMessage] = React.useState("");
  const [submitted, setSubmitted] = React.useState(false);
  const [loading, setLoading] = React.useState(false);

  const moodEmoji =
    satisfaction >= 9 ? "🤩" : satisfaction >= 7 ? "😊" : satisfaction >= 5 ? "🙂" : "🤔";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/v1/portal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "feedback",
          satisfaction,
          category,
          highlights,
          name,
          email,
          message,
        }),
      });
      if (res.ok) {
        setSubmitted(true);
        setMessage("");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6 pb-10">
      <div className="rounded-3xl border border-blue-500/30 bg-gradient-to-r from-[#1e3a8a] via-[#0f172a] to-[#020617] p-8 text-center text-white shadow-2xl">
        <div className="mx-auto inline-flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-500/15 px-3 py-1 text-xs font-extrabold uppercase tracking-widest text-amber-200">
          <Star className="h-3.5 w-3.5" />
          <span>Telemetry &amp; Product Experience</span>
        </div>
        <h1 className="mt-3 text-3xl font-black sm:text-4xl">Help Us Reach the Stars</h1>
        <p className="mt-2 text-sm text-slate-300">
          Your feedback directly shapes SkillGapAI&apos;s autonomous career agents and ATS models.
        </p>
      </div>

      {submitted ? (
        <div className="rounded-2xl border border-emerald-500/35 bg-emerald-500/15 p-6 text-center text-emerald-200">
          <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-400" />
          <h2 className="mt-2 text-lg font-extrabold text-white">
            Thank You for Sharing Your Feedback!
          </h2>
          <p className="mt-1 text-xs">
            Recorded in the SkillGapAI Product Telemetry Vault ({satisfaction}/10 rating).
          </p>
          <Button
            size="sm"
            variant="outline"
            className="mt-4"
            onClick={() => setSubmitted(false)}
          >
            Submit Another Note
          </Button>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="space-y-6 rounded-2xl border border-white/10 bg-[#0f172a]/85 p-6 sm:p-8"
        >
          {/* Satisfaction Slider */}
          <div className="rounded-2xl border border-white/10 bg-slate-950/75 p-5 text-center">
            <div className="text-4xl">{moodEmoji}</div>
            <label
              htmlFor="satisfaction-slider"
              className="mt-2 block text-sm font-extrabold text-white"
            >
              Overall Experience Rating: <span className="text-[#3b82f6]">{satisfaction} / 10</span>
            </label>
            <input
              id="satisfaction-slider"
              type="range"
              min={1}
              max={10}
              value={satisfaction}
              onChange={(e) => setSatisfaction(Number(e.target.value))}
              className="mt-3 w-full accent-[#3b82f6]"
            />
          </div>

          {/* Highlight Chips */}
          <div>
            <div className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-300">
              What stood out to you?
            </div>
            <div className="flex flex-wrap gap-2">
              {FEEDBACK_HIGHLIGHTS.map((item) => {
                const active = highlights.includes(item);
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() =>
                      setHighlights((prev) =>
                        prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
                      )
                    }
                    className={`rounded-full border px-3.5 py-1.5 text-xs font-bold transition-all ${
                      active
                        ? "border-[#3b82f6] bg-blue-500/20 text-blue-200"
                        : "border-white/10 bg-white/5 text-slate-400 hover:text-white"
                    }`}
                  >
                    {active ? "✓ " : "+ "}
                    {item}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Category Radio Pills */}
          <div>
            <div className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-300">
              Feedback Category
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {["General Praise", "Feature Request", "AI Quality", "Bug Report"].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`rounded-xl border py-2 text-xs font-bold ${
                    category === cat
                      ? "border-[#3b82f6] bg-[#3b82f6] text-white"
                      : "border-white/10 bg-slate-950 text-slate-400 hover:text-white"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              placeholder="Your Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <Input
              type="email"
              placeholder="Email Address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <Textarea
            required
            rows={4}
            placeholder="Tell us how we can make SkillGapAI even more impactful for your career..."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
          />

          <Button type="submit" size="lg" className="w-full" disabled={loading}>
            {loading ? "Transmitting..." : "🌟 Submit Feedback"}
          </Button>
        </form>
      )}
    </div>
  );
}

export function ContactSection({ data }: { data: DashboardPayload }) {
  const names = (data.user?.fullName || "").split(" ");
  const [firstName, setFirstName] = React.useState(names[0] || "");
  const [lastName, setLastName] = React.useState(names.slice(1).join(" ") || "");
  const [email, setEmail] = React.useState(data.user?.email || "");
  const [subject, setSubject] = React.useState("Enterprise Partnership / Support");
  const [message, setMessage] = React.useState("");
  const [sent, setSent] = React.useState(false);
  const [loading, setLoading] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/v1/portal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "contact",
          firstName,
          lastName,
          email,
          subject,
          message,
        }),
      });
      if (res.ok) {
        setSent(true);
        setMessage("");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8 pb-10">
      <div className="rounded-3xl border border-cyan-500/30 bg-gradient-to-r from-[#0f172a] via-[#1e293b] to-[#020617] p-8 text-white shadow-2xl">
        <span className="rounded-full border border-cyan-400/35 bg-cyan-500/15 px-3 py-1 text-xs font-extrabold uppercase tracking-widest text-cyan-300">
          📡 Direct Uplink • Support &amp; Enterprise
        </span>
        <h1 className="mt-2 text-3xl font-black sm:text-4xl">CONTACT NODE</h1>
        <p className="mt-1 max-w-xl text-sm text-slate-300">
          Connect with the SkillGapAI engineering &amp; career intelligence team for university
          deployments, enterprise HR integrations, or technical support.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left 3 Cyber Cards */}
        <div className="space-y-4 lg:col-span-5">
          <div className="rounded-2xl border border-white/10 bg-[#0f172a]/85 p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/15 text-blue-400">
                <Mail className="h-5 w-5" />
              </div>
              <div>
                <div className="text-[11px] font-extrabold uppercase tracking-widest text-slate-400">
                  Digital Frequency
                </div>
                <div className="text-sm font-bold text-white">support@skillgap.ai</div>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#0f172a]/85 p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-500/15 text-purple-400">
                <MapPin className="h-5 w-5" />
              </div>
              <div>
                <div className="text-[11px] font-extrabold uppercase tracking-widest text-slate-400">
                  Physical Coords
                </div>
                <div className="text-sm font-bold text-white">
                  Tech Innovation Hub, Tower B • Bengaluru &amp; SF
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#0f172a]/85 p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
                <Phone className="h-5 w-5" />
              </div>
              <div>
                <div className="text-[11px] font-extrabold uppercase tracking-widest text-slate-400">
                  Voice Uplink
                </div>
                <div className="text-sm font-bold text-white">+1 (800) SKILL-AI • Mon–Fri</div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Compose Message Form */}
        <div className="rounded-2xl border border-white/10 bg-[#0f172a]/85 p-6 lg:col-span-7">
          <div className="mb-4 font-mono text-xs font-bold text-cyan-400">
            {"// Compose Message Packet"}
          </div>

          {sent ? (
            <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/15 p-6 text-center">
              <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-400" />
              <div className="mt-2 text-base font-extrabold text-white">
                Transfer Complete — Uplink Acknowledged
              </div>
              <p className="mt-1 text-xs text-slate-300">
                Our engineering support desk will respond to {email} within 24 hours.
              </p>
              <Button
                size="sm"
                variant="outline"
                className="mt-4"
                onClick={() => setSent(false)}
              >
                Send Another Message
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <Input
                  required
                  placeholder="First Name"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                />
                <Input
                  placeholder="Last Name"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <Input
                  required
                  type="email"
                  placeholder="Email Address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
                <Input
                  required
                  placeholder="Subject"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                />
              </div>
              <Textarea
                required
                rows={5}
                placeholder="Write your message or enterprise integration inquiry..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
              />
              <Button type="submit" size="lg" className="w-full" disabled={loading}>
                <Send className="h-4 w-4" />
                <span>{loading ? "Transmitting..." : "INITIATE TRANSFER 🚀"}</span>
              </Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
