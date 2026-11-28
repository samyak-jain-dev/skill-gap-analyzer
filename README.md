# ⚡ SkillGapAI — AI-Powered Skill Gap Analyzer, ATS & Resume Superpowers

A production-oriented career intelligence, ATS auditing, resume building, and workflow automation platform built with **Next.js 15 (App Router)**, **React 19**, **TypeScript**, **Tailwind CSS**, **Recharts**, **PostgreSQL (Prisma ORM + Embedded PGlite / External Postgres)**, and **Google Gemini (`@google/genai` with automatic multi-model failover + `gemini-embedding-2`)**.

---

## 🚀 Quick Start

```bash
git clone https://github.com/samyak-jain-dev/skill-gap-analyzer.git
cd skill-gap-analyzer
npm install
npm run db:generate
npm run dev
```

Open **http://localhost:3000** in your browser:
- Click **Explore Demo Workspace 🚀** to jump straight into a pre-seeded engineering career workspace, OR
- Create a private account, upload a `.pdf`, `.docx`, or `.txt` resume, and run the full **4-Milestone AI Pipeline** and **Career Superpowers**.

---

## ✨ Core Features & Career Superpowers

1. **🗺️ 4-Milestone AI Pipeline (`m1` → `m4`)**:
   - **01 Data Ingestion**: Upload binary `.pdf` / `.docx` / `.txt` resumes + auto-fill or paste target Job Descriptions with instant Document Intelligence metrics.
   - **02 Skill Extraction**: NLP & Gemini entity recognition with inline confidence badges, category radar charts, and JSON export.
   - **03 Intelligent Gap Analysis**: Executive Match Scorecard gauge, `2×` critical skill weighting, interactive **Career Simulation Lab**, AI Interview Agent prep, and CSV export.
   - **04 Final Intelligence Report**: Executive dossier, 4-week strategic sprint roadmap, company-tier readiness, and certification ROI projections.
2. **📝 AI Resume Builder (`resume-builder`)**:
   - 3-step executive studio with **4 ATS-verified templates** (*Ivy League*, *Minimal*, *Modern*, *Creative*), a 7-tab split-screen editor with live **✨ AI Suggest Improvements** bullet optimization, real-time A4 preview, and print-ready PDF & standalone HTML export.
3. **🎯 ATS Score Checker (`ats`)**:
   - Simulates enterprise ATS parsers (*Greenhouse*, *Lever*, *Workday*) across a **4-Axis Benchmark Radar** (*Formatting*, *Content Impact*, *Structure Completeness*, *JD Keyword Alignment*), power-verb & cliché density, and live Gemini recruiter tips.
4. **🎓 Student Workstation & 👥 Enterprise HR Command Center**:
   - **Student Hub**: 4-Milestone Mission Tracker, Resume Evolution version history, Skill Gap Eraser quizzes, and a **Smart Job Board** with one-click applications and stage tracking.
   - **HR Command Center**: 5-stage Kanban pipeline (*Pending → Screening → Interview → Accepted → Rejected*), candidate evaluation panel, filterable Ecosystem CSV export, Requisition publisher synced live with the Student Job Board, and AI auto-screening / blind-review governance controls.
5. **🤖 Autonomous Career Mentor & Self-Healing Roadmaps**:
   - Grounded in **O\*NET 29.0**, **SFIA 9**, **ACM/IEEE CS2023**, **CNCF**, and **OWASP** frameworks.
   - Separates **Self-Reported** claims from **Assessment-Verified** quiz scores and automatically adapts weekly roadmap tasks when assessments uncover weak topics.

---

## 🔐 Environment Variables (`.env` / `.env.local`)

Copy `.env.example` to `.env.local`:

| Variable | Description |
|---|---|
| `USE_EMBEDDED_POSTGRES` | `"true"` (default) runs persistent local PostgreSQL 16 in `./.pgdata` via `@electric-sql/pglite` with zero external setup. Set `"false"` to use external `DATABASE_URL`. |
| `DATABASE_URL` | PostgreSQL connection string (`postgresql://user:pass@host:5432/dbname`) when `USE_EMBEDDED_POSTGRES="false"`. |
| `JWT_SECRET` | Secret key signing `HttpOnly` HS256 session cookies (`7d` expiration). |
| `GEMINI_API_KEY` | Google AI Studio key (`https://aistudio.google.com/apikey`). Automatically fails over across `gemini-4-hydrogen`, `gemini-3.5-flash-lite`, `gemini-4-argon`, and `gemini-4-neon` during high-demand `503`/`429` spikes. Can also be configured inside **Profile & Gemini Config**. |
| `GEMINI_MODEL` | Preferred primary Gemini model (defaults to `gemini-4-hydrogen`). |
| `CRON_SECRET` | Shared secret header (`x-cron-secret`) for scheduled progress sweeps via `POST /api/v1/automations`. |
