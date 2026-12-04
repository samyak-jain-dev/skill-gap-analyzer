# SkillGapAI

Skill gap analyzer, ATS checker, resume builder, and career workflow platform built with Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, Recharts, PostgreSQL (Prisma ORM with embedded PGlite or external Postgres), and Google Gemini (`@google/genai` with multi-model failover and `gemini-embedding-2`).

**Live Demo:** https://skill-gap-analyzer-eight-ashen.vercel.app/

![SkillGapAI workspace preview](docs/preview.png)

## Quick Start

```bash
git clone https://github.com/samyak-jain-dev/skill-gap-analyzer.git
cd skill-gap-analyzer
npm install
npm run db:generate
npm run dev
```

Open **http://localhost:3000** in your browser:
- Click **Explore Demo Workspace** to open a pre-seeded engineering workspace, or
- Create an account, upload a `.pdf`, `.docx`, or `.txt` resume, and run the 4-milestone pipeline.

## Core Features

1. **4-Milestone Pipeline (`m1` to `m4`)**
   - **01 Data Ingestion:** Upload binary `.pdf`, `.docx`, or `.txt` resumes and paste or auto-fill target Job Descriptions with document metrics.
   - **02 Skill Extraction:** NLP and Gemini entity recognition with inline confidence badges, category radar charts, and JSON export.
   - **03 Gap Analysis:** Match Scorecard gauge, `2x` critical skill weighting, interactive Career Simulation Lab, interview prep, and CSV export.
   - **04 Final Report:** Readiness dossier, 4-week sprint roadmap, company-tier readiness, and certification ROI estimates.
2. **Resume Builder (`resume-builder`)**
   - 3-step editor with 4 ATS-oriented templates (*Ivy League*, *Minimal*, *Modern*, *Creative*), a 7-tab split-screen editor with Gemini bullet suggestions, live A4 preview, and print-ready PDF and standalone HTML export.
3. **ATS Score Checker (`ats`)**
   - Simulates ATS parsers (*Greenhouse*, *Lever*, *Workday*) across a 4-axis benchmark radar (*Formatting*, *Content Impact*, *Structure Completeness*, *JD Keyword Alignment*), action-verb and cliché checks, and Gemini recruiter feedback.
4. **Student Workspace & HR Portal**
   - **Student Hub:** 4-Milestone tracker, Resume version history, Skill Gap quizzes, and a Job Board with one-click applications and stage tracking.
   - **HR Portal:** 5-stage Kanban pipeline (*Pending*, *Screening*, *Interview*, *Accepted*, *Rejected*), candidate evaluation panel, filterable CSV export, Requisition publisher synced with the Student Job Board, and auto-screening / blind-review controls.
5. **Career Mentor & Adaptive Roadmaps**
   - Grounded in **O\*NET 29.0**, **SFIA 9**, **ACM/IEEE CS2023**, **CNCF**, and **OWASP** frameworks.
   - Separates **Self-Reported** claims from **Assessment-Verified** quiz scores and adapts weekly roadmap tasks when assessments uncover weak topics.

## Testing & CI

```bash
npm test
npm run typecheck
npm run build
```

GitHub Actions (`.github/workflows/ci.yml`) runs Vitest unit tests, TypeScript type checking, and a production build on every push and pull request.

## Environment Variables (`.env` / `.env.local`)

Copy `.env.example` to `.env.local`:

| Variable | Description |
| :--- | :--- |
| `USE_EMBEDDED_POSTGRES` | `"true"` (default) runs local PostgreSQL 16 in `./.pgdata` via `@electric-sql/pglite` with no external database setup. Set `"false"` to use external `DATABASE_URL`. |
| `DATABASE_URL` | PostgreSQL connection string (`postgresql://user:pass@host:5432/dbname`) when `USE_EMBEDDED_POSTGRES="false"`. |
| `JWT_SECRET` | Secret key signing `HttpOnly` HS256 session cookies (`7d` expiration). |
| `GEMINI_API_KEY` | Google AI Studio key (`https://aistudio.google.com/apikey`). Fails over across `gemini-4-hydrogen`, `gemini-3.5-flash-lite`, `gemini-4-argon`, and `gemini-4-neon` during `503`/`429` spikes. Can also be configured inside **Profile & Gemini Config**. |
| `GEMINI_MODEL` | Preferred primary Gemini model (defaults to `gemini-4-hydrogen`). |
| `CRON_SECRET` | Shared secret header (`x-cron-secret`) for scheduled progress sweeps via `POST /api/v1/automations`. |

## License

MIT License. See [LICENSE](LICENSE) for details.
