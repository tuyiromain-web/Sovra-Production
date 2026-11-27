# TEST_READY — Sovra-Production E2E Browser Test Suite

**Status**: READY & VERIFIED  
**Milestone**: M5 — Browser Testing / E2E Testing Track (`sub_orch_m5_e2e`)  
**Gate Verdict**: Reviewer `APPROVE` | Challenger `CONFIRMED` | Forensic Auditor `CLEAN`

---

## 1. Quick Start

```bash
# Check Python, Playwright, Google Chrome, and node_modules
python3 tests/e2e/run_e2e.py --check-env

# Run the full opaque-box E2E suite (auto-starts Express+Vite dev server if needed)
python3 tests/e2e/run_e2e.py

# Or target an already-running server
python3 tests/e2e/run_e2e.py --base-url http://localhost:3000
```

---

## 2. Verified Artifacts

- [TEST_INFRA.md](TEST_INFRA.md) — Dual Track E2E methodology & Tier 1–4 mapping for all 11 features in `PROJECT.md § Feature Inventory`.
- [tests/e2e/run_e2e.py](tests/e2e/run_e2e.py) — Single CLI runner (`--check-env`, `--base-url`).
- [tests/e2e/helpers.py](tests/e2e/helpers.py) — Chrome launcher (`/usr/bin/google-chrome`), server lifecycle manager, `ErrorCollector` (with strict `/api/` and non-benign 404 enforcement), and viewport overflow helper.
- [tests/e2e/test_routes_and_auth.py](tests/e2e/test_routes_and_auth.py) — 5 tests covering `/`, `/login`, `/signup`, `/workspace` unauthenticated gate, and `/unknown` fallback.
- [tests/e2e/test_landing_interactions.py](tests/e2e/test_landing_interactions.py) — 6 tests covering section anchors, `ThemeToggle` persistence, `TenantIsolationDiagram`, `AcademicDocPipelineDiagram`, curriculum review canvas (including 4-note cap & clear), and Search Campus Directory modal.
- [tests/e2e/test_responsive_and_api.py](tests/e2e/test_responsive_and_api.py) — 5 tests covering `375x812` / `768x1024` / `1440x900` viewports (zero horizontal overflow), mobile navigation drawer + `Escape`, `/api/health`, `/api/gemini/generate`, and CORS headers.

---

## 3. Latest Independent Verification Results

- `python3 -m py_compile tests/e2e/*.py` → **exit `0`**
- `python3 tests/e2e/run_e2e.py --check-env` → **exit `0`** (`Python 3.12.16`, `Playwright OK`, `/usr/bin/google-chrome OK`, `node_modules OK`)
- `python3 tests/e2e/run_e2e.py` → **exit `0`** (**16/16 tests passed**, 0 failed, 0 errors against live `http://localhost:3000`)

---

## 4. Known Scope Boundaries

- Authenticated `AppWorkspace` views (`OverviewView`, `ProgramsMatrixView`, `FacultyDocsLedger`, `ResourceVaultView`, `StudentsRolesView`, `SettingsView`) require live Supabase test credentials and are documented in `TEST_INFRA.md` for credentialed M6/CI runs.
