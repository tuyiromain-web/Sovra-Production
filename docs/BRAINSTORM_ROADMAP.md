# Sovra Product Strategy, Architecture & Brainstorm Roadmap

> **Track:** M1 — Brainstorm & Product Architecture (`sub_orch_m1_brainstorm`)  
> **Repository:** `tuyiromain-web/Sovra-Production` (`sovra-academic-network`)  
> **Status:** Architecture & Integration Blueprint (Aligned with `PROJECT.md` M1–M6)

---

## 1. Executive Summary & Current State Audit

Sovra has completed a high-craft visual and multi-tenant foundation in the active workspace (`src/components/workspace/*`) governed by `DESIGN.md` (**Modern Editorial Luxury**), backed by a 14-table Supabase PostgreSQL schema (`supabase/migrations/20261112000001_core_schema.sql`) and 4 Supabase Storage buckets (`supabase/migrations/20261112000003_storage_buckets.sql`). However, a significant **product-surface gap** exists between the active 6-tab workspace, the public landing page promises, and five feature-rich legacy components that remain disconnected from `WorkspaceShell.tsx`.

### 1.1 Active Workspace vs. Disconnected Legacy Modules

| Surface / Module | Current State | Design & Tenant Alignment |
| :--- | :--- | :--- |
| **Active 6-Tab Workspace** (`src/components/workspace/WorkspaceShell.tsx`, `WorkspaceSidebar.tsx`, `WorkspaceContext.tsx`, `TenantSwitcher.tsx`) | Wired to `schools`, `courses`, `resources`, and `profiles` via `WorkspaceContext.tsx` with Realtime subscriptions scoped to `activeSchoolId`. Tabs: `overview`, `programs`, `documents`, `vault`, `students`, `settings` (`src/components/workspace/workspaceTypes.ts`). **Note:** `20261126000001_security_hardening.sql` locks all tenant tables to `school_id = public.get_current_user_school_id()` (1:1 with `profiles.school_id`), so switching `activeSchoolId` in `TenantSwitcher.tsx` returns 0 rows for other schools until multi-school membership (`school_memberships`) is added in Phase 4. | Strictly adheres to `DESIGN.md` (Plus Jakarta Sans, 1px hairline borders, `#FFFFFF`/`#000000` + `#0F3D91`/`#2563EB`). |
| **AI Research Copilot** (`src/components/PharmaAI.tsx`, `2,852` lines; `src/components/PharmaAIMarkdown.tsx`) | **Disconnected.** Persists sessions to `localStorage` (`sovra_ai_sessions` / `pharmalink_ai_sessions`) instead of `ai_chat_sessions` / `ai_chat_messages`. Hardcodes pharmacy prompts and `INES-Ruhengeri`. M4's `server.ts` already enforces `requireSupabaseAuth` and `SOVRA_SYSTEM_INSTRUCTION` server-side; `generateClinicalFallback` remains pharmacy-specific. | Legacy styling; pharmacy-specific branding (`PharmaAI`). |
| **Attendance** (`src/components/AttendanceTab.tsx`, `444` lines) | **Disconnected.** Calls `fetchAllAttendanceSessions()` / `createAttendanceSessionRecord()` in `src/services/supabaseApi.ts` which hardcode `DEFAULT_SCHOOL_ID` and lack `school_id` filtering. Hardcodes `"INES-Ruhengeri Campus"` and `"PHA 211"`. | Legacy glassmorphic UI. |
| **Assignments & Grading** (`src/components/AssignmentsTab.tsx`, `332` lines) | **Disconnected.** Calls `fetchAllAssignments()` / `createAssignment()` (hardcoded `DEFAULT_SCHOOL_ID`). Student submission handler stubs `fileUrl: "#"` (and `"online_submission_notes.txt"` for note-only submissions) instead of uploading to the `assignments` Storage bucket. | Legacy glassmorphic UI. |
| **Cohort Forum** (`src/components/ForumTab.tsx`, `422` lines) | **Disconnected.** Calls `fetchAllForumPosts()` / `createForumPost()` (hardcoded `DEFAULT_SCHOOL_ID`). Locked to `ForumPost.category` pharmacy union in `src/types.ts`. | Legacy glassmorphic UI. |
| **Admin Portal** (`src/components/AdminPortalTab.tsx`, `1,330` lines) | **Disconnected.** Hardcodes `"INES-Ruhengeri Pharmacy Division Administrators"` and `"INES-Ruhengeri Pharmacy Library"`. Overlaps with `FacultyDocsLedger.tsx` and `StudentsRolesView.tsx`. | Legacy dark/slate styling. |
| **Notifications** (`notifications` table + `src/services/supabaseApi.ts`) | **Disconnected.** `WorkspaceContext.tsx` has zero notification state/subscriptions. M4's `20261126000001_security_hardening.sql` (lines 492–526) scoped `notifications` SELECT/INSERT to `school_id` and restricted UPDATE to `user_id = (SELECT auth.uid())`, meaning school-wide broadcasts (`user_id IS NULL`) currently **cannot be marked as read at all** until `notification_reads` is introduced. | No UI bell or drawer in `WorkspaceShell.tsx`. |

### 1.2 Landing Page Promise vs. Workspace Reality Gap

`src/pages/LandingPage.tsx` was concurrently updated by M2 on Pillars 03 & 04 (`03 / Members & Role Governance` and `04 / Workspace Overview & Settings`) to match the active 6-tab workspace, while `#future` still advertises the upcoming AI, Exchange, and Planner roadmap:
- **Disconnected Legacy Modules vs. Active Workspace**: Cohort discussions (`ForumTab.tsx`), live roll call (`AttendanceTab.tsx`), assignments (`AssignmentsTab.tsx`), and real-time campus notifications (`notifications`) remain disconnected from `WorkspaceShell.tsx` and `WorkspaceContext.tsx` pending Phases 1–2.
- **Upcoming Innovations (`#future`)**:
  1. *Sovra AI Study & Citation Copilot* (grounded in lecturer-verified materials, APA/IEEE/Harvard citations, multilingual English/Kinyarwanda/French).
  2. *Cohort Discussions, Attendance & Grading* (automated roll call, moderated forums, assignment deadlines & alerts).
  3. *Academic Export & Research Exchange* (one-click institutional PDF compendiums, inter-university research exchange, peer reviews).

### 1.3 Cross-Track Coordination (`PROJECT.md`)

- **M2 (Marketing Track)**: Owns `src/pages/LandingPage.tsx`, `src/components/diagrams/AcademicDocPipelineDiagram.tsx`, `README.md`, and `docs/MARKETING_STRATEGY.md`. M2 should ensure `#features` and `#future` copy accurately reflects the phased rollout below, and generalize `PHA-201` / `Pharmacy` diagram examples when Phase 3 begins.
- **M3 (Builder Track)**: Owns `WorkspaceSidebar.tsx`, `FacultyDocsLedger.tsx`, `ResourceVaultView.tsx`, `SettingsView.tsx`, `App.tsx`, `LoginPage.tsx`, `SignUpPage.tsx`. M3's `schoolId` preservation across auth and `TenantSwitcher.tsx` wiring are prerequisites for Phase 1 multi-tenant scoping.
- **M4 (Security Audit Track)**: Owns `server.ts` and `supabase/migrations/20261126000001_security_hardening.sql`. Phase 3 Copilot integration MUST adopt M4's `Authorization: Bearer <supabase_jwt>` contract and structured `mode`/`faculty` parameters (never client-supplied raw `systemInstruction`).
- **M5 (E2E Testing Track)**: Owns `tests/e2e/**`, `TEST_INFRA.md`, `TEST_READY.md`. Every phase below should ship with corresponding Playwright E2E coverage (multi-tenant isolation, notification read-state, assignment storage upload, and Copilot persistence).

---

## 2. Navigation & UI Architecture Strategy (Solving the 6-Tab Constraint)

### 2.1 The Constraint
`WorkspaceShell.tsx` renders a fixed mobile bottom navigation bar (`grid-cols-6`) with 6 slots (`Overview`, `Courses`, `Docs`, `Vault`, `Members`, `Settings`), while `WorkspaceSidebar.tsx` renders a flat 6-item `Academic Menu` list. Adding 4+ new modules (`Copilot`, `Assignments`, `Attendance`, `Forum`, `Admin/Governance`, `Notifications`) as top-level bottom tabs would break mobile ergonomics (`grid-cols-10` is unusable on 375px viewports) and violate `DESIGN.md`'s editorial restraint.

### 2.2 Proposed Navigation Architecture

1. **Top Utility Bar (Global Ambient Utilities — Zero Tab Cost)**:
   - **Desktop** (`WorkspaceShell.tsx` top utility bar alongside `UserAvatarMenu`) and **Mobile** (sticky header at `WorkspaceShell.tsx:70-89` alongside `UserAvatarMenu` and `Menu` toggle):
     - **Notification Bell Trigger**: Hairline rectangular button (`border border-[var(--border)]`) with an unread count indicator (`tabular-nums`, `--accent` text—no pulsing dot, per `DESIGN.md`). Opens a slide-over **Notifications Drawer** (reusing the `DocumentReaderDrawer.tsx` pattern).
     - **Sovra Copilot Trigger**: Hairline rectangular button (`Sovra Copilot` on desktop; keep the `< 640px` mobile sticky header compact by using an icon-only Copilot trigger or placing Copilot inside the `More` overlay). Opens a **Slide-over / Split Copilot Panel** so students and lecturers can query the AI while viewing `FacultyDocsLedger`, `ResourceVaultView`, or `AssignmentsTab` without losing context.

2. **Grouped Sidebar Navigation (`WorkspaceSidebar.tsx`)**:
   Expand `WorkspaceTab` in `src/components/workspace/workspaceTypes.ts` and group `WorkspaceSidebar.tsx` into three clean uppercase section headers (`text-[10px] font-semibold tracking-wider uppercase text-[var(--ink-muted)]`):
   - **Academic Core**: `Overview`, `Courses`, `Faculty Documentation`, `Resource Vault`
   - **Campus Engagement**: `Assignments`, `Attendance`, `Cohort Forum`
   - **Administration**: `Members & Roles`, `Governance` (for `Admin` / `Lecturer` roles, replacing `AdminPortalTab`), `Settings`

3. **Mobile Bottom Navigation (`grid-cols-6` Preserved) & Fixed Overlay `More` Drawer**:
   Keep exactly 6 slots in the mobile bottom bar:
   - Slots 1–5: `Overview`, `Courses`, `Docs`, `Vault`, **`Tasks`** (use a concise 1-word label instead of `"Assignments"` to avoid truncation in `grid-cols-6` on 375px viewports).
   - Slot 6: **`More`** — opens the mobile navigation drawer containing `Attendance`, `Cohort Forum`, `Members & Roles`, `Governance`, `Settings`, and `TenantSwitcher`. **Important:** `mobileMenuOpen` in `WorkspaceShell.tsx` (lines 92–99) currently renders **inline in document flow above `<main>`** rather than as a fixed overlay drawer; Phase 2 must convert it to a fixed slide-over or bottom-sheet overlay (or scroll-to-top) so tapping `More` while scrolled down works reliably.

4. **`DESIGN.md` Compliance Checklist for New Surfaces**:
   - **Typography**: `Plus Jakarta Sans` only (`font-sans`); `tabular-nums` for counts, grades, timestamps, and attendance codes; **zero** monospace fonts.
   - **Surfaces & Borders**: Pure `--bg` (`#FFFFFF` / `#000000`) and `--surface` (`#F7F7F7` / `#0D0D0D`) with 1px hairline `--border` (`#E5E5E5` / `#1F1F1F`). Remove `backdrop-blur-md` glassmorphism on mobile bars if strict surface purity is desired.
   - **Color Discipline**: 95% neutral surface; `--accent` (`#0F3D91` / `#2563EB`) reserved strictly for primary CTAs, active nav borders, and focus rings. Zero gradients, zero rounded pill badges, zero pulsing dots.

---

## 3. Phased Integration Plan (Phases 1–4)

### Phase 1 — Multi-Tenant API Scoping & Notification Utility (Quick Wins)
**Goal:** Eliminate `DEFAULT_SCHOOL_ID` leaks in `src/services/supabaseApi.ts`, fix `notifications` tenant/read-state isolation, and surface real-time campus notifications in `WorkspaceShell.tsx`.

1. **Multi-Tenant API Scoping (`src/services/supabaseApi.ts`)**:
   - Refactor legacy `fetchAll*` and `create*` functions to require `schoolId: string` (matching `fetchCoursesBySchool`, `fetchResourcesBySchool`, `fetchProfilesBySchool`):
     - `fetchAssignmentsBySchool(schoolId)` / `createAssignment(schoolId, ...)`
     - `fetchForumPostsBySchool(schoolId)` / `createForumPost(schoolId, ...)`
     - `fetchAttendanceSessionsBySchool(schoolId)` / `createAttendanceSessionRecord(schoolId, ...)`
     - `fetchNotificationsBySchool(schoolId, userId)` / `createNotificationRecord(schoolId, ...)`
   - Remove all `DEFAULT_SCHOOL_ID` (`00000000-0000-0000-0000-000000000001`) fallbacks from write operations.

2. **Per-User Broadcast Read State (`notification_reads` Migration & `supabaseApi.ts`)**:
   - M4's `supabase/migrations/20261126000001_security_hardening.sql` (lines 492–526) **already** replaced the `notifications` SELECT, INSERT, and UPDATE policies so that SELECT/INSERT are scoped to `school_id = public.get_current_user_school_id()` and UPDATE requires `user_id = (SELECT auth.uid())`.
   - Because UPDATE requires `user_id = (SELECT auth.uid())`, school-wide broadcasts (`user_id IS NULL`) currently **cannot be marked as read at all** until `notification_reads` is introduced.
   - Add a migration creating `public.notification_reads (notification_id UUID REFERENCES public.notifications(id) ON DELETE CASCADE, user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE, read_at TIMESTAMPTZ DEFAULT NOW(), PRIMARY KEY (notification_id, user_id))` with strict `user_id = (SELECT auth.uid())` RLS (plus `school_id` check via `notifications` join) so broadcast read-state is per-user.
   - Update `src/services/supabaseApi.ts` (`markNotificationAsReadInDb` and `markAllNotificationsAsReadInDb`) to target `notification_reads` (upsert/insert) instead of mutating `notifications.is_read`.

3. **WorkspaceContext & Shell Integration**:
   - Add `notifications`, `unreadNotificationCount`, `markNotificationRead(id)`, and `markAllNotificationsRead()` to `WorkspaceContext.tsx`, plus a Realtime `postgres_changes` listener on `notifications` filtered by `school_id=eq.${activeSchoolId}`.
   - Add a minimalist **Notification Bell + Slide-Over Drawer** to `WorkspaceShell.tsx`.
   - **TenantSwitcher Constraint**: Note that because `20261126000001_security_hardening.sql` locks all tenant tables to `school_id = public.get_current_user_school_id()` (1:1 with `profiles.school_id`), `TenantSwitcher.tsx` switching `activeSchoolId` to another school will return 0 rows until multi-school membership (`school_memberships`) is added in Phase 4.

---

### Phase 2 — Re-integrating Campus Modules (`ForumTab`, `AttendanceTab`, `AssignmentsTab`, `AdminPortalTab`)
**Goal:** Bring Pillar 03 & 04 features into the active workspace under `DESIGN.md` with full multi-tenant and Storage wiring.

1. **Design System Refactor**:
   - Port `ForumTab.tsx`, `AttendanceTab.tsx`, `AssignmentsTab.tsx`, and `AdminPortalTab.tsx` into `src/components/workspace/` (e.g., `ForumView.tsx`, `AttendanceView.tsx`, `AssignmentsView.tsx`, `GovernanceView.tsx`) using `DESIGN.md` tokens, 1px hairline borders, and `useWorkspace()` context.
   - Replace hardcoded `"INES-Ruhengeri Campus"` (`AttendanceTab.tsx`), `"e.g., PHA 211"` (`AttendanceTab.tsx`), and `"INES-Ruhengeri Pharmacy Division Administrators"` (`AdminPortalTab.tsx`) with `activeSchool.name` and dynamic `courses` from `WorkspaceContext`.

2. **Real Storage Uploads, Resubmission RLS, & Note-Only Submissions**:
   - Replace the `fileUrl: "#"` stub in `AssignmentsTab.tsx` with `uploadStorageFile("assignments", `${assignmentId}/${currentUser.id}/${safeName}`, file)` matching `20261112000003_storage_buckets.sql` (`assignments/{assignment_id}/{student_id}/submission.pdf`).
   - **Storage Resubmission RLS Fix**: `supabase/migrations/20261112000003_storage_buckets.sql` (lines 78–95) only defines `SELECT` and `INSERT` policies on `storage.objects` for `bucket_id = 'assignments'` (no `UPDATE` or `DELETE` policies). Consequently, `uploadStorageFile` (`upsert: true` in `src/services/supabaseApi.ts`) will fail with an RLS error on resubmission unless a `storage.objects FOR UPDATE` policy (scoped to `(storage.foldername(name))[2] = (SELECT auth.uid())::text`) is added or unique timestamped object paths are used.
   - **Note-Only Submissions (`AssignmentsTab.tsx:71`)**: Currently, submitting an online note without a file sets `fileName: "online_submission_notes.txt"` with `fileUrl: "#"`. In Phase 2, either upload a generated `Blob`/`File` containing `onlineNote` to `assignments/{assignment_id}/{student_id}/online_submission_notes.txt` or store `submission_text` in `assignment_submissions` with `file_path = NULL` (skipping signed-URL creation when no file is attached).
   - Persist `file_path` alongside `file_url` in `assignment_submissions` via `submitAssignmentFile()`, and add a signed-URL download helper (`supabase.storage.from("assignments").createSignedUrl(...)`) since the `assignments` bucket is `public = false`.

3. **Unified School-Scoped Governance (`AdminPortalTab` -> `GovernanceView`)**:
   - Consolidate overlapping admin actions (resource approval queue, member role management, school announcement broadcasting) into `GovernanceView.tsx` scoped strictly to `activeSchool.id` and gated by `currentUser.role === "Admin" || currentUser.role === "Lecturer"`.

---

### Phase 3 — Domain Generalization & AI Copilot Persistence (`PharmaAI` -> `SovraCopilot`)
**Goal:** Transform Sovra from a single-school pharmacy prototype into a multi-faculty university platform with persisted, secure AI Copilot sessions.

1. **Domain Generalization (Removing Pharmacy Hardcoding)**:
   - **`src/types.ts`**: Replace `ForumPost.category` pharmacy-only union (`"Pharmacology" | "Pharmaceutics" | "Medicinal Chemistry" | "Pharmacognosy" | "General"`) with dynamic, school-configurable or general academic categories (`"Coursework" | "Research" | "Lab & Practicals" | "Exams & Revision" | "General"` + optional `course_code` tag).
   - **Database & Profiles**: Update `profiles.avatar_theme` default (`'General Apothecary'` in `20261112000001_core_schema.sql`) to `'Academic Editorial'`.
   - **AI Proxy (`server.ts`)**: Building on M4's existing `requireSupabaseAuth` middleware and server-side `SOVRA_SYSTEM_INSTRUCTION` baseline in `server.ts`, add structured `mode` + `faculty` parameters, rename `generateClinicalFallback` to `generateAcademicFallback`, and generalize fallback prompts/responses from clinical pharmacy to multi-faculty university disciplines (with an optional `faculty` plugin/mode).
   - **Diagrams (`src/components/diagrams/AcademicDocPipelineDiagram.tsx`)**: Coordinate with M2 to replace `PHA-201 • Clinical Science Track` and `Pharmacy / Year 2 / PHA-201 / Syllabus.pdf` with multi-faculty examples.

2. **AI Copilot Persistence (`ai_chat_sessions` & `ai_chat_messages`)**:
   - **Schema Migration & Backfill**: Add `school_id UUID REFERENCES public.schools(id) ON DELETE CASCADE` and `course_id UUID REFERENCES public.courses(id) ON DELETE SET NULL` to `public.ai_chat_sessions` (currently only has `user_id` in `20261112000001_core_schema.sql`). **Explicitly backfill `ai_chat_sessions.school_id` from `public.profiles`** (e.g., `UPDATE public.ai_chat_sessions s SET school_id = p.school_id FROM public.profiles p WHERE s.user_id = p.id AND s.school_id IS NULL;`) *before* enforcing `user_id = (SELECT auth.uid()) AND school_id = public.get_current_user_school_id()` in RLS, so existing sessions are not silently hidden by `NULL = ...`.
   - **API Layer (`src/services/supabaseApi.ts`)**: Add `fetchAiSessions(userId, schoolId)`, `createAiSession(...)`, `updateAiSession(...)`, `deleteAiSession(...)`, `fetchAiMessages(sessionId)`, and `appendAiMessage(...)`.
   - **Attachments**: Wire Copilot file/image uploads to the private `ai-attachments` bucket (`ai-attachments/{user_id}/{session_id}/file`, already provisioned in `20261112000003_storage_buckets.sql`).
   - **Remove `localStorage`**: Deprecate `sovra_ai_sessions` and `pharmalink_ai_sessions` in `PharmaAI.tsx` (with an optional one-time import prompt for existing local sessions).

3. **Modularization & Security Contract**:
   - Decompose the 2,852-line `src/components/PharmaAI.tsx` into `src/components/workspace/copilot/`:
     - `CopilotDrawer.tsx` (workspace-wide slide-over + full-view toggle)
     - `CopilotSessionList.tsx` (Supabase-persisted session history)
     - `CopilotMessageList.tsx` (uses refactored markdown renderer)
     - `CopilotComposer.tsx` (multimodal input + `ai-attachments` upload)
     - `CopilotStudyPlanner.tsx` (schedule generator using `WorkspaceContext.courses`)
   - **M4 Security Alignment**: Build on M4's `requireSupabaseAuth` + `SOVRA_SYSTEM_INSTRUCTION` baseline in `server.ts` so all requests to `POST /api/gemini/generate` and `POST /api/gemini/stream` send `Authorization: Bearer <supabase_jwt>` and structured `{ mode, faculty, courseCode, thinkingMode }` fields rather than raw `systemInstruction` overrides.

---

### Phase 4 — Future Roadmap (`#future`) & Multi-University Pilot Expansion
**Goal:** Deliver the `#future` innovations promised on `LandingPage.tsx` and scale across Rwandan & East African universities.

1. **AI Study & Citation Companion**:
   - **Verified Resource Grounding (RAG)**: Index approved `resources` (`approved = true` in the active `school_id`) using `pgvector` embeddings so Copilot answers cite exact lecture slides, syllabi, and past papers from the student's own university.
   - **Citation & Quiz Engine**: Built-in APA, IEEE, and Harvard citation formatter/checker + practice quizzes generated directly from selected `ResourceDocument` items.

2. **Cross-University Research Exchange**:
   - **Opt-In Cross-Tenant Publishing**: Allow `Lecturer` and `Admin` users to flag selected `resources` (`visibility: 'school' | 'exchange'`) for an accredited inter-university repository while preserving strict tenant isolation for private coursework.
   - **Peer Review & PDF Compendiums**: Structured faculty peer-review workflows and one-click institutional PDF syllabus/compendium exports.

3. **Automated Exam & Curriculum Planner**:
   - Leverage `courses.credits` and `ScheduleEvent` (`src/types.ts`) to provide degree credit audits, conflict-free timetable generation, and exam revision calendars tied to `assignments.due_date`.

4. **Multi-University Pilot Expansion (`INES-Ruhengeri`, `Kigali College of Science`, & Regional Campuses)**:
   - **Multi-School Membership (`school_memberships`)**: Because `20261126000001_security_hardening.sql` locks tenant tables to `school_id = public.get_current_user_school_id()` (1:1 with `profiles.school_id`), `TenantSwitcher.tsx` switching `activeSchoolId` currently yields 0 rows for non-primary schools; introduce a `school_memberships (user_id, school_id, role)` join table and update `get_current_user_school_id()` / RLS predicates to enable true cross-campus switching for visiting lecturers and multi-campus admins.
   - **Institutional Onboarding**: Domain-verified sign-up (`schools.domain`, e.g., `@ines.ac.rw`) with automated `school_id` assignment on signup and a self-serve "Register Institution" flow backed by M4's secure RPC.
   - **Localization**: First-class UI & AI Copilot support for **English, Kinyarwanda, and French** (building on the Kinyarwanda detection already present in `server.ts`).

---

## 4. Prioritized Open Questions for the User

### P0 — High Impact (Blocks Architecture & UX Decisions)
1. **Mobile Bottom Nav Slot Allocation (`WorkspaceShell.tsx`)**: We currently have 6 fixed bottom-nav tabs (`Overview`, `Courses`, `Docs`, `Vault`, `Members`, `Settings`). When we add `Assignments`, `Attendance`, and `Cohort Forum` in Phase 2, do you prefer:
   - **(A)** Replacing `Members` or `Settings` on mobile with a **`More` drawer** (keeping 6 slots) while moving `Members` & `Settings` into the `More` menu, **or**
   - **(B)** Consolidating `Docs` + `Vault` into a single `Library` tab on mobile to free up a primary slot for `Assignments`?
2. **Sovra Copilot Surface Pattern**: Should the refactored `SovraCopilot` live primarily as a **slide-over drawer** accessible from any tab (so students can ask questions *while* reading a syllabus in `FacultyDocsLedger`), or as a **dedicated full-page workspace tab**, or both?
3. **Domain Scope for Pilot Launch**: Should Phase 3 completely remove pharmacy-specific modes (`PHA 211`, clinical interaction checker, dosage calculator) in favor of general university faculties, or preserve them as an **opt-in "Health & Pharmacy Faculty" plugin** enabled per `school` or `course`?

### P1 — Medium Impact (Shapes Phase 2–3 Implementation)
4. **Notification Targeting & Noise Control**: When a Lecturer or Class Rep broadcasts an announcement or creates an assignment, should notifications target **everyone in `activeSchool`**, or filter by **`academic_year` (e.g., Year 2 only)** and **`course_code`**?
5. **Assignment Submission & Grading Workflow**: In `AssignmentsTab.tsx`, should students be allowed to **resubmit** an assignment before the `due_date` (overwriting the file in `assignments/{assignment_id}/{student_id}/` while `grade IS NULL`, as `20261112000002_rls_policies.sql` currently permits), and should `Admin` or only `Lecturer` roles be allowed to post grades?
6. **Legacy `localStorage` AI Chat Migration**: For existing users who have saved sessions in `localStorage` (`sovra_ai_sessions`), do you want a **one-time automatic import** into `ai_chat_sessions` upon first login after Phase 3 ships, or a clean cutover?

### P2 — Low Impact (Pilot & Growth Details)
7. **Multi-University Domain Enforcement**: For pilot campuses (`INES-Ruhengeri`, `Kigali College of Science`), should signup **strictly require** an institutional email matching `schools.domain` (e.g., `@ines.ac.rw`), or allow personal emails (`@gmail.com`) with manual approval by a campus `Admin`?
8. **Localization Priority**: `LandingPage.tsx` `#future` highlights English, Kinyarwanda, and French. Which UI surfaces should be localized first—**AI Copilot responses only**, or **full workspace navigation & labels** via `i18n`?
