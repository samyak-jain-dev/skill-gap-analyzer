# SkillBridge AI — AI-Powered Skill Gap Analyzer & Intelligent Automation Platform

A production-oriented career intelligence and workflow automation platform built with **Next.js 15 (App Router)**, **React 19**, **TypeScript**, **Tailwind CSS**, **shadcn/ui**, **Recharts**, **PostgreSQL (Prisma ORM + Embedded PGlite / External Postgres)**, and **Google Gemini 4 (`@google/genai` `gemini-4-hydrogen` + `gemini-embedding-2`)**.

---

## Quick Start

```bash
cd "/Users/samyakjain/.gemini/antigravity/scratch/skill Gap Analyer"
npm install
npm run db:generate
npm run dev
```

Open **http://localhost:3000** in your browser.
- Click **Try Live Demo** to explore a pre-seeded career profile (`demo@skillbridge.ai` / `DemoPass123!`), OR
- Create a brand-new account, upload a `.pdf`, `.docx`, or `.txt` resume, and watch the 6 AI automations execute live.

---

## Environment Variables Setup (`.env`)

Copy `.env.example` to `.env` (already pre-created for local development):

| Variable | Description |
|---|---|
| `USE_EMBEDDED_POSTGRES` | `"true"` (default) boots persistent local PostgreSQL 16 in `./.pgdata` via `@electric-sql/pglite` with zero external installation. Set to `"false"` to connect to external cloud/local PostgreSQL via `DATABASE_URL`. |
| `DATABASE_URL` | Standard PostgreSQL connection string (`postgresql://user:pass@host:5432/dbname`) used when `USE_EMBEDDED_POSTGRES="false"`. |
| `JWT_SECRET` | Secret key used to sign `HttpOnly` HS256 session cookies (`7d` expiration). |
| `GEMINI_API_KEY` | Google AI Studio API key (`https://aistudio.google.com/apikey`). Powers live `gemini-4-hydrogen` structured extraction, dynamic quiz synthesis, and contextual mentor chat, plus `gemini-embedding-2` semantic vectors. Can also be configured and tested live in **Profile & Settings** inside the dashboard! |
| `GEMINI_MODEL` | Defaults to `gemini-4-hydrogen` (also supports `gemini-4-argon`, `gemini-4-neon`, `gemini-4-carbon`). |
| `CRON_SECRET` | Shared secret header (`x-cron-secret`) for triggering scheduled weekly progress sweeps via `POST /api/v1/automations`. |

---

## Core Architecture & Features

1. **User Profile, Manual Skill Rating & Resume Intelligence (Automation 1)**:
   - Parses binary `.pdf` (`unpdf` + multimodal Gemini document input) and `.docx` (`mammoth`) resumes, stages extracted skills/education/experience/projects and missing resume warnings for user review & editing prior to profile sync.
2. **Grounded Skill Gap Analysis & Transparent Scoring (Automation 3)**:
   - Benchmarks skills against cited industry frameworks (**O\*NET 29.0**, **SFIA 9**, **ACM/IEEE CS2023**, **CNCF**, **OWASP**) with explicit verification dates and custom framework authoring.
   - Separates **Self-Reported** ratings from **Assessment-Verified** levels using transparent weighted math and user challenge overrides.
3. **Job Description Analyzer (Automation 2)**:
   - Evaluates pasted job descriptions or public job URLs (with SSRF private-IP protection) to compute listing compatibility % and pre-application checklists.
4. **Self-Adapting Personalized Learning Roadmap & AI Assessments (Automation 4)**:
   - Generates weekly/daily tasks with curated resources and coding prompts; automatically injects remedial reinforcement drills when quiz topics are missed or rebuilds when career goals change.
5. **Progress Monitoring & Readiness Alerts (Automations 5 & 6)**:
   - Tracks study minutes, emits weekly progress reports, flags inactivity, and notifies users upon crossing the 75%+ application-ready threshold.
6. **Contextual AI Career Assistant**:
   - Answers career questions grounded in the user's actual PostgreSQL readiness metrics, skill gaps, active roadmap, and hybrid cosine RAG learning resources.
