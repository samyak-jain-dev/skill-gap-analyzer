"use client";

import * as React from "react";
import {
  CheckCircle2,
  Mail,
  MapPin,
  Clock,
  Send,
  Star,
  Check,
  Plus,
  MessageSquare,
} from "lucide-react";
import { DashboardPayload } from "@/types/dashboard";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";

const FEEDBACK_HIGHLIGHTS = [
  "Skill Gap Accuracy",
  "ATS Score Checker",
  "AI Resume Builder",
  "Dashboard Clarity",
  "Learning Roadmap",
  "AI Career Mentor",
];

export function FeedbackSection({ data }: { data: DashboardPayload }) {
  const [satisfaction, setSatisfaction] = React.useState(9);
  const [category, setCategory] = React.useState("General Feedback");
  const [highlights, setHighlights] = React.useState<string[]>([
    "Skill Gap Accuracy",
    "ATS Score Checker",
  ]);
  const [name, setName] = React.useState(data.user?.fullName || "");
  const [email, setEmail] = React.useState(data.user?.email || "");
  const [message, setMessage] = React.useState("");
  const [submitted, setSubmitted] = React.useState(false);
  const [loading, setLoading] = React.useState(false);

  const ratingLabel =
    satisfaction >= 9
      ? "Very satisfied"
      : satisfaction >= 7
      ? "Satisfied"
      : satisfaction >= 5
      ? "Mixed experience"
      : "Needs improvement";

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
        <div className="mx-auto inline-flex items-center gap-1.5 rounded-full border border-blue-400/35 bg-blue-500/15 px-3 py-1 text-xs font-extrabold uppercase tracking-widest text-blue-200">
          <MessageSquare className="h-3.5 w-3.5" />
          <span>Product Feedback</span>
        </div>
        <h1 className="mt-3 text-3xl font-black sm:text-4xl">Share Your Feedback</h1>
        <p className="mt-2 text-sm text-slate-300">
          Let us know what is working well, what felt unclear, or what you would like us to build
          next.
        </p>
      </div>

      {submitted ? (
        <div className="rounded-2xl border border-emerald-500/35 bg-emerald-500/15 p-6 text-center text-emerald-200">
          <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-400" />
          <h2 className="mt-2 text-lg font-extrabold text-white">Thanks for your feedback</h2>
          <p className="mt-1 text-xs">
            We recorded your {satisfaction}/10 rating and notes for the product team.
          </p>
          <Button
            size="sm"
            variant="outline"
            className="mt-4"
            onClick={() => setSubmitted(false)}
          >
            Send Another Response
          </Button>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="space-y-6 rounded-2xl border border-white/10 bg-[#0f172a]/85 p-6 sm:p-8"
        >
          <div className="rounded-2xl border border-white/10 bg-slate-950/75 p-5 text-center">
            <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-amber-500/15 text-amber-400">
              <Star className="h-5 w-5" />
            </div>
            <label
              htmlFor="satisfaction-slider"
              className="mt-2 block text-sm font-extrabold text-white"
            >
              Overall Rating: <span className="text-[#3b82f6]">{satisfaction} / 10</span>{" "}
              <span className="font-normal text-slate-400">({ratingLabel})</span>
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

          <div>
            <div className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-300">
              Which features did you use?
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
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold transition-all ${
                      active
                        ? "border-[#3b82f6] bg-blue-500/20 text-blue-200"
                        : "border-white/10 bg-white/5 text-slate-400 hover:text-white"
                    }`}
                  >
                    {active ? <Check className="h-3 w-3" /> : <Plus className="h-3 w-3" />}
                    <span>{item}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-300">
              Topic
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {["General Feedback", "Feature Request", "Recommendation Quality", "Bug Report"].map(
                (cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`rounded-xl border px-2 py-2 text-xs font-bold ${
                      category === cat
                        ? "border-[#3b82f6] bg-[#3b82f6] text-white"
                        : "border-white/10 bg-slate-950 text-slate-400 hover:text-white"
                    }`}
                  >
                    {cat}
                  </button>
                )
              )}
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
            placeholder="Share details on what worked well or what could be improved..."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
          />

          <Button type="submit" size="lg" className="w-full" disabled={loading}>
            {loading ? "Submitting..." : "Submit Feedback"}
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
  const [subject, setSubject] = React.useState("Account or Resume Support");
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
      <div className="rounded-3xl border border-white/10 bg-gradient-to-r from-[#0f172a] via-[#1e293b] to-[#020617] p-8 text-white shadow-2xl">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-400/35 bg-blue-500/15 px-3 py-1 text-xs font-extrabold uppercase tracking-widest text-blue-300">
          <Mail className="h-3.5 w-3.5" />
          <span>Customer Support</span>
        </span>
        <h1 className="mt-2 text-3xl font-black sm:text-4xl">Contact Us</h1>
        <p className="mt-2 max-w-xl text-sm text-slate-300">
          Have a question about your skill gap report, resume export, or university and team
          accounts? Send us a message below and we will reply within one business day.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Contact Info Cards in Plain English */}
        <div className="space-y-4 lg:col-span-5">
          <div className="rounded-2xl border border-white/10 bg-[#0f172a]/85 p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-500/15 text-blue-400">
                <Mail className="h-5 w-5" />
              </div>
              <div>
                <div className="text-xs font-semibold text-slate-400">Email</div>
                <div className="text-sm font-bold text-white">support@skillgap.ai</div>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#0f172a]/85 p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-purple-500/15 text-purple-400">
                <MapPin className="h-5 w-5" />
              </div>
              <div>
                <div className="text-xs font-semibold text-slate-400">Office</div>
                <div className="text-sm font-bold text-white">Bengaluru, Karnataka, India</div>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#0f172a]/85 p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
                <Clock className="h-5 w-5" />
              </div>
              <div>
                <div className="text-xs font-semibold text-slate-400">Support Hours</div>
                <div className="text-sm font-bold text-white">
                  Monday – Friday, 9:00 AM – 6:00 PM IST
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Plain-English Message Form */}
        <div className="rounded-2xl border border-white/10 bg-[#0f172a]/85 p-6 lg:col-span-7">
          <h2 className="mb-4 text-base font-extrabold text-white">Send a Message</h2>

          {sent ? (
            <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/15 p-6 text-center">
              <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-400" />
              <div className="mt-2 text-base font-extrabold text-white">Message Sent</div>
              <p className="mt-1 text-xs text-slate-300">
                Thanks for reaching out. Our team will follow up at {email} within one business day.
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
                <div>
                  <label htmlFor="contact-first" className="mb-1 block text-xs font-medium text-slate-300">
                    First Name
                  </label>
                  <Input
                    id="contact-first"
                    required
                    placeholder="Aarav"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                  />
                </div>
                <div>
                  <label htmlFor="contact-last" className="mb-1 block text-xs font-medium text-slate-300">
                    Last Name
                  </label>
                  <Input
                    id="contact-last"
                    placeholder="Sharma"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                  />
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="contact-email" className="mb-1 block text-xs font-medium text-slate-300">
                    Email Address
                  </label>
                  <Input
                    id="contact-email"
                    required
                    type="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                <div>
                  <label htmlFor="contact-subject" className="mb-1 block text-xs font-medium text-slate-300">
                    Subject
                  </label>
                  <Input
                    id="contact-subject"
                    required
                    placeholder="How can we help?"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                  />
                </div>
              </div>
              <div>
                <label htmlFor="contact-message" className="mb-1 block text-xs font-medium text-slate-300">
                  Message
                </label>
                <Textarea
                  id="contact-message"
                  required
                  rows={5}
                  placeholder="Tell us how we can help..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                />
              </div>
              <Button type="submit" size="lg" className="w-full" disabled={loading}>
                <Send className="h-4 w-4" />
                <span>{loading ? "Sending..." : "Send Message"}</span>
              </Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
