# Sovra-Production — E2E Test Infrastructure (`TEST_INFRA.md`)

This document defines the automated End-to-End (E2E) testing architecture, Dual Track (Tiers 1–4) feature coverage matrix, runner usage, environment variables, and prerequisites for `Sovra-Production` (`sovra-academic-network`).

---

## 1. Prerequisites & Runtime Environment

| Requirement | Expected Path / Package | Notes |
|---|---|---|
| Python | `python3` (3.10+) | Uses stdlib (`unittest`, `urllib`, `subprocess`, `json`, `os`, `sys`, `time`, `signal`) |
| Playwright (Python) | `playwright` (`playwright.sync_api`) | Installed in the active Python environment |
| Browser Binary | `/usr/bin/google-chrome` | Launched with `--no-sandbox`, `--disable-dev-shm-usage`, and headless by default |
| Node Dependencies | `node_modules/` | Required for starting the local Express + Vite dev server (`npm run dev` / `npx tsx server.ts`) when `SOVRA_BASE_URL` is not pointing to an already-running server |

Verify prerequisites without launching a browser or server:

```bash
python3 tests/e2e/run_e2e.py --check-env
```

---

## 2. Runner Command & Environment Variables

### Primary Runner

```bash
python3 tests/e2e/run_e2e.py
```

### CLI Options

| Flag | Description |
|---|---|
| `--check-env` | Verifies Python version, `playwright.sync_api`, `/usr/bin/google-chrome`, and `node_modules` presence, then exits `0` (ready) or `1` (missing prerequisite). |
| `--base-url URL` | Targets an already-running Sovra server (overrides `SOVRA_BASE_URL` and skips local server startup). |

### Environment Variables

| Variable | Default | Description |
|---|---|---|
| `SOVRA_BASE_URL` | `http://localhost:<SOVRA_PORT>` | Base URL of a running Sovra instance. If unset, `run_e2e.py` checks `http://localhost:<SOVRA_PORT>/api/health`; if unreachable, it spawns `npm run dev` (or `npx tsx server.ts`) and polls `/api/health` for up to 30 seconds before terminating the process group cleanly on exit. |
| `SOVRA_PORT` | `3000` | Port used when constructing the default local URL and starting the local server. |
| `HEADLESS` | `1` (headless) | Set `HEADLESS=0` to launch `/usr/bin/google-chrome` in headed mode for local visual debugging. |

---

## 3. Dual Track E2E Testing Methodology (Tiers 1–4)

The E2E suite in `tests/e2e/` uses an opaque-box browser-first approach (Python Playwright + Chrome + `urllib.request` API checks):

- **Tier 1 (Feature Coverage)**: Core functional verification of public routes (`/`, `/login`, `/signup`, `/workspace` unauthenticated gate), landing page interactive diagrams and modals, auth form flows, and Express API endpoints (`/api/health`, `/api/gemini/generate`). Authenticated workspace views (`OverviewView`, `ProgramsMatrixView`, `StudentsRolesView`, `FacultyDocsLedger`, `ResourceVaultView`, `SettingsView`, `TenantSwitcher`) require live Supabase credentials (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and a test user session); unauthenticated deep-links to `/workspace` are verified to gate to `LoginPage`.
- **Tier 2 (Boundary & Corner Cases)**: Empty form submissions, short passwords (`< 8` characters), unknown routes (`/unknown-route-123`), nonexistent campus directory search queries (`zzzznonexistent`), curriculum review canvas max 4 notes cap + `Clear` reset, and zero horizontal overflow (`scrollWidth <= innerWidth + 1`) across `375x812`, `768x1024`, and `1440x900`.
- **Tier 3 (Cross-Feature Combinations)**: Theme persistence (`LIGHT` ↔ `DARK`, `html.dark`, `html[data-theme]`, `localStorage["sovra-theme"]`) across `page.reload()` and route navigation (`/` → `/login` → `/signup`), Search Directory campus selection → auth flow, Mobile navigation drawer (`375x812`) + `Escape` key dismissal, and Express API security headers (`x-powered-by` absent), rate-limiting, CORS, and input/JWT validation.
- **Tier 4 (Real-World User Scenarios)**: End-to-end prospective student/faculty journey: landing on `/`, inspecting section anchors (`#product`, `#features`, `#future`, `#about`), interacting with `TenantIsolationDiagram` and `AcademicDocPipelineDiagram`, annotating the curriculum review canvas, searching the campus directory, toggling Dark mode, and navigating to Sign Up / Sign In; plus unauthenticated deep-link to `/workspace`.

---

## 4. Feature Inventory Coverage Matrix (`PROJECT.md § Feature Inventory`)

| # | Feature | Milestone | Tier 1 (Feature Coverage) | Tier 2 (Boundary & Corner Cases) | Tier 3 (Cross-Feature Combinations) | Tier 4 (Real-World Scenarios) | E2E Test File(s) |
|---|---|---|---|---|---|---|---|
| 1 | Institutional Workspaces (Multi-Tenant) | M3 | Verify `TenantIsolationDiagram` campus switching (`Kigali College of Science`, `Academy of Health & Medicine`), `SignUpPage` school selector & `"Register New University"` tab; note: live `TenantSwitcher` in `AppWorkspace` requires authenticated Supabase session | Verify empty school name/code validation in `"Register New University"` mode; unauthenticated `/workspace` redirects to `LoginPage` | Search Directory school selection → auth flow (`LoginPage` / `SignUpPage`) | Prospective user inspects campus spaces on `/` and navigates to register/join university | `test_landing_interactions.py`, `test_routes_and_auth.py` |
| 2 | Auth, Sign Up & RBAC Hardening | M4 | Verify `/login` form, password show/hide toggle, `"Forgot password?"` reset flow (`#reset-email`, `"Send Reset Link"`), `"Back to Sign In"`, and `/signup` role selector (`Student`, `Class Representative`, `Lecturer` → `"Staff ID (Optional)"`) | Empty `/login` submit triggers `role="alert"`; `/signup` password `< 8` chars triggers `role="alert"`; `Admin` role not exposed in self-service `"Join Existing University"` dropdown | Switching `"Join Existing University"` ↔ `"Register New University"` clears stale alerts and updates `aria-selected` | New user switches to `"Lecturer"` or `"Register New University"` and validates form before submission | `test_routes_and_auth.py` |
| 3 | Cross-Tenant RLS & Storage Isolation | M4 | Verify unauthenticated `/workspace` renders `LoginPage` (no leaked tenant data); verify public landing & auth routes expose no cross-tenant private records | Deep-link to `/workspace` without session never renders `AppWorkspace` | Unauthenticated API/UI access across `/workspace` and `/login` preserves isolation | Unauthenticated user attempting direct `/workspace` access is cleanly gated to Sign In | `test_routes_and_auth.py` |
| 4 | Express API Security & Deployment | M4 | `GET /api/health` returns `200` with `status == "healthy"` and valid `time`; `POST /api/gemini/generate` handles invalid/unauthenticated requests cleanly | `POST /api/gemini/generate` with `{}` returns `400` or `401` (when M4 JWT auth is active), never `500` | `x-powered-by` header absent; `Origin: http://localhost:3000` CORS check on `/api/health` returns expected headers without `500` | Server startup health poll + API resilience under unauthenticated/empty payloads | `test_responsive_and_api.py` |
| 5 | Build, Deps & Vercel Alignment | M3 | Runner verifies `node_modules` and serves SPA + `/api/health` cleanly with zero uncaught `pageerror`s | Unknown route `/unknown-route-123` falls back to `LandingPage` without 404 crash | Vite/Express SPA fallback + API routes coexist cleanly | Full suite runs against live Express + Vite server lifecycle | `run_e2e.py`, `test_routes_and_auth.py` |
| 6 | Overview, Courses & Members Views | M5 | Unauthenticated `/workspace` gate verified; authenticated `OverviewView`, `ProgramsMatrixView`, `StudentsRolesView` require live Supabase credentials (documented as credential-gated) | Unauthenticated deep-link `/workspace` boundary check | Theme state and navigation remain intact when gated to `LoginPage` | User clicks `"Open Campus Portal"` or deep-links `/workspace` and is routed to Sign In | `test_routes_and_auth.py` |
| 7 | Faculty Docs & Resource Vault UX | M3 | Landing page preview of syllabus & resource library (`AcademicDocPipelineDiagram` steps `01`–`04`, curriculum review canvas); live `FacultyDocsLedger` / `ResourceVaultView` / modals require live Supabase session | Curriculum canvas max 4 notes (`prev.slice(-3)`) + `Clear` button empties notes | `AcademicDocPipelineDiagram` step transitions update both `Current Stage:` header and `<h4>` | Faculty/student explores 4-step course lifecycle and tests curriculum review canvas | `test_landing_interactions.py` |
| 8 | Settings View Consistency | M3 | Verify `SignUpPage` `Academic Year` dropdown includes `Year 1`–`Year 5`; live `SettingsView.tsx` (`Year 1`–`Year 5` + `All Years`) requires live Supabase session | Switching role to `"Lecturer"` replaces `#signup-year` with `"Staff ID (Optional)"` | Role ↔ academic year field synchronization during onboarding | Student selects `Year 5` or switches to `Lecturer` during sign up | `test_routes_and_auth.py` |
| 9 | Landing Page & Editorial Positioning | M2 | `/` title contains `Sovra`, `<h1>` visible, section anchors (`#product`, `#features`, `#future`, `#about`) target matching `<section id="...">`, `ThemeToggle`, `TenantIsolationDiagram`, `AcademicDocPipelineDiagram`, Search modal | Search modal query `"zzzznonexistent"` shows empty state; unknown route falls back to `/` | `ThemeToggle` (`LIGHT` ↔ `DARK`) persists in `localStorage["sovra-theme"]`, `html.dark`, `html[data-theme]` across reload and `/login` | Prospective student browses landing page, searches `"Kigali"`, toggles Dark mode, navigates to `/login` | `test_landing_interactions.py`, `test_responsive_and_api.py` |
| 10 | Sovra AI Copilot & Disconnected Modules | M1 | Landing `"Future Products"` (`#future`) section renders roadmap cards; `POST /api/gemini/generate` endpoint reachable and validated | Empty `{}` payload to `POST /api/gemini/generate` returns `400` or `401`, never `500` | `#future` anchor navigation + responsive card layout across mobile/tablet/desktop | User inspects upcoming AI Study & Citation Companion roadmap and API responds safely | `test_landing_interactions.py`, `test_responsive_and_api.py` |
| 11 | Automated Browser & E2E Test Suite | M5 | `tests/e2e/run_e2e.py` discovers and executes all `test_*.py` modules via `unittest` + Playwright Chrome | `--check-env` detects missing `node_modules` or binaries without crashing; zero horizontal overflow at `375x812`, `768x1024`, `1440x900` | Console & `pageerror` listeners attached across all routes and viewports | Single-command CI/local verification (`python3 tests/e2e/run_e2e.py`) | `tests/e2e/*` |

---

## 5. Suite File Structure

```text
tests/e2e/
├── __init__.py                   # Package marker
├── helpers.py                    # Chrome launcher, server lifecycle, console/pageerror & overflow helpers
├── test_routes_and_auth.py       # Tier 1–3 tests for /, /login, /signup, /workspace gate, unknown routes
├── test_landing_interactions.py  # Tier 1–4 tests for anchors, ThemeToggle, diagrams, canvas, search modal
├── test_responsive_and_api.py    # Tier 2–3 tests for 375/768/1440 viewports, mobile drawer, Express API & CORS
└── run_e2e.py                    # CLI entrypoint (--check-env, --base-url, server lifecycle, unittest runner)
```
