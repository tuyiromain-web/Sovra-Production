# Sovra - Academic Network & Resource Workspace

![Sovra Logo](/public/sovra-logo.svg)

Sovra is an automated academic documentation and resource-sharing network platform for schools and universities. Each school operates as an isolated workspace with its own students, programs, faculty documentation, and resources.

## Active Platform Capabilities

- **Institutional Multi-Tenant Workspaces:** Isolated university tenants backed by Supabase PostgreSQL Row-Level Security (`school_id` isolation), supporting dedicated member rosters, course matrices, and storage buckets (`avatars`, `resources`, `assignments`, `ai-attachments`).
- **6-Tab Academic Workspace:** Focused operational interface comprising **Overview** (live institutional metrics), **Courses** (program/course matrix across `Year 1`–`Year 5`), **Faculty Documentation** (centralized academic ledger & reader drawer), **Resource Vault** (verified lecture notes, past papers, lab reports, and syllabi), **Members & Roles** (`Admin`, `Lecturer`, `Class Representative`, `Student`), and **Settings** (academic cohort filtering & theme preferences).
- **Modern Editorial Luxury Design System (`DESIGN.md`):** Strict single-typeface discipline (**Plus Jakarta Sans** only), `1px` hairline borders, dual pure surfaces — **Pure White** (`#FFFFFF` / `#0F3D91` deep cobalt accent) and **OLED Pure Dark** (`#000000` / `#2563EB` accent) — governed by the 95% surface rule with zero glassmorphism, gradient washes, or pill badges.
- **Express + Gemini AI Backend Proxy (`server.ts`):** Production-hardened Express 5 server with Helmet security headers, `trust proxy`, and `/api/gemini/generate` + `/api/gemini/stream` endpoints (`@google/genai` with offline fallback).

## Roadmap / Upcoming Modules

- **Discussion Forum:** Course-scoped academic discussion threads with role-based moderation and category filtering.
- **Automated Check-in Registry (Attendance):** Real-time lecture session attendance check-ins with time-limited verification codes.
- **Assignments & Grading:** Structured assignment submission workflows, grading rubrics, and real-time cohort notifications.
- **Sovra AI Research Copilot UI:** Interactive frontend copilot workspace connecting to the Express/Gemini proxy for syllabus-grounded study guides, calculation verification, and multilingual tutoring (English, Kinyarwanda, French).
- **Academic Export Engine:** One-click generation of standardized institutional PDF compendiums and syllabus summaries.

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 6, Tailwind CSS v4, `next-themes`, Lucide Icons
- **Backend / API:** Node.js, Express 5, Helmet, `@google/genai` SDK
- **Data & Auth:** Supabase Auth, PostgreSQL (RLS multi-tenancy), Supabase Storage
- **Build & Dev Tools:** Vite 6, esbuild, `tsx`

## 🏁 Getting Started

### Prerequisites

- Node.js (v18+)
- npm or bun

### Installation

```bash
# Clone the repository
git clone https://github.com/tuyiromain-web/Sovra-Production.git
cd Sovra-Production

# Install dependencies
npm install
```

### Environment Configuration

Create a `.env` file in the root directory based on `.env.example`:

```env
VITE_SUPABASE_URL=https://<your-project>.supabase.co
VITE_SUPABASE_ANON_KEY=<your-anon-key>
GEMINI_API_KEY=<your-gemini-api-key>
```

### Development

```bash
npm run dev
```

Visit `http://localhost:3000` in your browser.

### Production Build

```bash
npm run build
npm start
```

## 📄 License

Apache-2.0
