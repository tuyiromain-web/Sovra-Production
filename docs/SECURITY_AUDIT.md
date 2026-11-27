# Sovra Production — Security Audit Report (M4)

**Audit Scope:** `tuyiromain-web/Sovra-Production` (Supabase PostgreSQL Schema & RLS, Supabase Storage, Express AI Proxy `server.ts`, Legacy Auth Components, Secrets Hygiene, and Deployment Topology)  
**Audit Track:** M4 Security Audit Track (`sub_orch_m4_security`)  
**Date:** 2026-11-26  

---

## Executive Summary

A full-stack security review of the Sovra Academic Network identified **4 Critical**, **6 High**, **5 Medium**, and **3 Low** security findings across database RBAC, multi-tenant Row Level Security (RLS), Supabase Storage, the Express AI proxy (`server.ts`), legacy client-side auth components, and deployment configuration.

All in-scope backend, database migration, storage, and legacy auth vulnerabilities have been **remediated in M4** via:
- `supabase/migrations/20261126000001_security_hardening.sql`
- `server.ts`
- `src/components/AuthPage.tsx`
- `src/components/ProfileTab.tsx`

Out-of-scope items (`vercel.json`, `src/pages/SignUpPage.tsx`, `package.json`, `src/supabaseClient.ts`, `.env.example`) are documented with their exact status (`OPEN — Tracked in M3/Backlog`) for follow-up.

---

## Findings & Remediation Matrix

| ID | Severity | Domain | Finding Summary | Status |
|----|----------|--------|-----------------|--------|
| **SEC-01** | **Critical** | Auth & RBAC | Self-service `Admin` privilege escalation via `raw_user_meta_data->>'role'` in `public.handle_new_user()` | **REMEDIATED** (M4) |
| **SEC-02** | **Critical** | Auth & RBAC | Users could self-modify `role` and `school_id` via `"Users can update own profile"` RLS policy on `public.profiles` | **REMEDIATED** (M4) |
| **SEC-03** | **Critical** | Express API | Unauthenticated `/api/gemini/generate` and `/api/gemini/stream` endpoints (no JWT verification) | **REMEDIATED** (M4) |
| **SEC-04** | **Critical** | Legacy Auth | Client-side 6-digit OTP bypass, `localStorage` auth bypass, email-substring role inference, and hardcoded role-switching passcodes in `AuthPage.tsx` & `ProfileTab.tsx` | **REMEDIATED** (M4) |
| **SEC-05** | **High** | Cross-Tenant RLS | Cross-tenant `OR public.get_current_user_role() = 'Admin'` bypasses on `schools`, `profiles`, `courses`, `resources`, `assignments`, `forum_posts`, `attendance_sessions`, `notifications` | **REMEDIATED** (M4) |
| **SEC-06** | **High** | Cross-Tenant RLS | Missing parent-tenant `school_id` checks on `assignment_submissions`, `forum_replies` (`USING (true)`), and `attendance_logs` | **REMEDIATED** (M4) |
| **SEC-07** | **High** | Cross-Tenant RLS | Global `user_id IS NULL` leak on `notifications` UPDATE policy and missing `school_id` scope on `notifications` SELECT/INSERT/UPDATE | **REMEDIATED** (M4) |
| **SEC-08** | **High** | Storage | Stored XSS via `image/svg+xml` allowed in public `avatars` bucket | **REMEDIATED** (M4) |
| **SEC-09** | **High** | Storage | Cross-tenant file read/write/delete in `resources` and `assignments` `storage.objects` policies | **REMEDIATED** (M4) |
| **SEC-10** | **High** | Express API | Permissive CORS `else` branch (`callback(null, true)`) and prefix matching (`startsWith`) allowing arbitrary origins with `credentials: true` | **REMEDIATED** (M4) |
| **SEC-11** | **Medium** | Express API | Client-supplied `systemInstruction` override enabling prompt injection on `/api/gemini/generate` and `/api/gemini/stream` | **REMEDIATED** (M4) |
| **SEC-12** | **Medium** | Express API | Hardcoded `PORT = 3000`, inconsistent placeholder API key checks (`MY_GEMINI_API_KEY` vs `YOUR_GEMINI_API_KEY`), and silent error swallowing in Gemini loops | **REMEDIATED** (M4) |
| **SEC-13** | **Medium** | Deployment / CSP | `vercel.json` catch-all rewrite routes `/api/*` to `/index.html` instead of Express backend; `SignUpPage.tsx` needs wiring to `register_school_workspace` RPC | **OPEN — Tracked in M3/Backlog** |
| **SEC-14** | **Medium** | Express API / CSP | Helmet `scriptSrc` and `styleSrc` include `'unsafe-inline'` in production | **OPEN — Tracked in Backlog** |
| **SEC-15** | **Medium** | Secrets Hygiene | `.env.example` and `src/supabaseClient.ts` embed a concrete Supabase project URL and `anon` JWT fallback | **OPEN — Tracked in Backlog** |
| **SEC-16** | **Low** | Dependencies | Unused `bcryptjs` and `jsonwebtoken` (plus `@types/*`) in `package.json` | **OPEN — Tracked in Backlog** |
| **SEC-17** | **Low** | Auth UX | `AuthPage.tsx` allowed selecting `Admin` during self-signup | **REMEDIATED** (M4) |
| **SEC-18** | **Low** | School Onboarding | `schools` table lacked a secure self-service workspace creation RPC that safely promotes only the creator of a *new* school | **REMEDIATED** (M4) |

---

## Detailed Findings & Remediation

### 1. Supabase Auth & RBAC (`handle_new_user()`, `profiles` RLS)
- **SEC-01 (Critical — REMEDIATED):** `public.handle_new_user()` in `20261112000001_core_schema.sql` accepted `'Admin'` directly from `NEW.raw_user_meta_data->>'role'` and overwrote `role` on `ON CONFLICT (id) DO UPDATE`. Any user calling `supabase.auth.signUp()` with `{ data: { role: 'Admin' } }` gained full Admin privileges.
  - **Remediation:** `20261126000001_security_hardening.sql` recreates `public.handle_new_user()` to default to `'Student'`, restrict metadata roles to `('Student', 'Class Representative', 'Lecturer')` (never `'Admin'`), validate `school_id` UUID against `public.schools`, and omit `role`/`school_id` from `ON CONFLICT (id) DO UPDATE`.
- **SEC-02 (Critical — REMEDIATED):** `"Users can update own profile"` in `20261112000002_rls_policies.sql` only checked `id = (SELECT auth.uid())`, allowing any authenticated user to `UPDATE public.profiles SET role = 'Admin', school_id = '...'`.
  - **Remediation:** Added `BEFORE UPDATE` trigger `protect_profile_role_and_school` (`protect_profile_role_and_school_fn()`) blocking `role` or `school_id` changes unless `current_setting('app.bypass_profile_guard', true) = 'on'`, `auth.uid() IS NULL`, or the caller is a same-school `'Admin'` (and `school_id` remains unchanged). Recreated `"Users can update own profile"` and `"Admins can update all profiles"` with `WITH CHECK` guards.
- **SEC-18 (Low/High — REMEDIATED):** Added `SECURITY DEFINER` RPC `public.register_school_workspace(p_name, p_code, p_domain, p_country)` (granted to `authenticated`) to create a new school and atomically promote `auth.uid()` to `'Admin'` of that new school using transaction-local `set_config('app.bypass_profile_guard', 'on', true)`.

### 2. Cross-Tenant RLS Isolation (All 14 Tables)
- **SEC-05, SEC-06, SEC-07 (High — REMEDIATED):**
  - `schools`, `profiles`, `courses`, `resources`, `assignments`, `forum_posts`, `attendance_sessions`: Removed `OR public.get_current_user_role() = 'Admin'` cross-tenant bypasses; enforced `school_id = public.get_current_user_school_id()` (and `id = public.get_current_user_school_id()` for `schools` UPDATE/DELETE).
  - `assignment_submissions`: Added `EXISTS (SELECT 1 FROM public.assignments a WHERE a.id = assignment_id AND a.school_id = public.get_current_user_school_id())` on SELECT/INSERT/UPDATE.
  - `forum_replies`: Replaced `USING (true)` on SELECT and unguarded INSERT with `EXISTS (SELECT 1 FROM public.forum_posts p WHERE p.id = post_id AND p.school_id = public.get_current_user_school_id())`.
  - `attendance_logs`: Added `EXISTS (SELECT 1 FROM public.attendance_sessions s WHERE s.id = session_id AND s.school_id = public.get_current_user_school_id())` on SELECT and `AND s.is_active = true` on INSERT.
  - `notifications`: Scoped SELECT, INSERT, and UPDATE to `school_id = public.get_current_user_school_id()`, and removed `OR user_id IS NULL` from the UPDATE policy so users can only update their own notifications.
  - `forum_upvotes`, `ai_chat_sessions`, `ai_chat_messages`: Already strictly scoped to `user_id = (SELECT auth.uid())` (verified).

### 3. Supabase Storage (`avatars`, `resources`, `assignments`)
- **SEC-08 (High — REMEDIATED):** `avatars` bucket is public and included `'image/svg+xml'`, enabling stored XSS if a malicious SVG is uploaded and opened directly. Removed `'image/svg+xml'` from `storage.buckets` (`avatars`).
- **SEC-09 (High — REMEDIATED):**
  - `resources` bucket policies allowed any authenticated user to read or upload to any school's folder. Recreated SELECT, INSERT, and DELETE policies enforcing `(storage.foldername(name))[1] = public.get_current_user_school_id()::text`.
  - `assignments` bucket SELECT policy allowed any `Lecturer`/`Admin` to read submissions across all schools. Recreated `"Students and staff access assignment submissions"` to verify `EXISTS (SELECT 1 FROM public.assignments a WHERE a.id::text = (storage.foldername(name))[1] AND a.school_id = public.get_current_user_school_id())`.

### 4. Express API (`server.ts`)
- **SEC-03 (Critical — REMEDIATED):** Added `requireSupabaseAuth` middleware on `POST /api/gemini/generate` and `POST /api/gemini/stream`. Extracts `Authorization: Bearer <token>`, returns `401` if missing/malformed, verifies the JWT via `supabaseServer.auth.getUser(token)` when Supabase env vars are configured, and returns `503` in `production` if Supabase auth is unconfigured.
- **SEC-10 (High — REMEDIATED):** Changed CORS origin check from `origin.startsWith(o)` + `else { callback(null, true); }` to exact `allowedOrigins.includes(origin)` and `else { callback(new Error("Not allowed by CORS")); }`.
- **SEC-11 (Medium — REMEDIATED):** Removed client-supplied `systemInstruction` override in `/api/gemini/generate`, `/api/gemini/stream`, and `generateClinicalFallback()`; always enforces server-defined `SOVRA_SYSTEM_INSTRUCTION`.
- **SEC-12 (Medium — REMEDIATED):** Configured `PORT = Number(process.env.PORT) || 3000`, unified placeholder API key checks via `isValidGeminiApiKey()` (rejecting empty, `"MY_GEMINI_API_KEY"`, and `"YOUR_GEMINI_API_KEY"`), and added `console.error(...)` logging for Gemini model/stream failures.
- **SEC-14 (Medium — OPEN — Tracked in Backlog):** Helmet CSP in `server.ts` still includes `'unsafe-inline'` in `scriptSrc` and `styleSrc` in production; should be replaced with nonces or hashes once Vite build pipeline supports CSP nonces.

### 5. Legacy Dead Auth Code (`AuthPage.tsx`, `ProfileTab.tsx`)
- **SEC-04 & SEC-17 (Critical / Low — REMEDIATED):**
  - `src/components/AuthPage.tsx`: Removed client-side 6-digit OTP generation/verification (`generatedCode`, `handleVerifyCodeAndLogin`, `handleResendCode`), `localStorage` profile lookup bypass, email-substring role inference (`admin`/`lec`/`rep`), and the `Admin` signup option. Replaced password recovery with standard `supabase.auth.resetPasswordForEmail()`.
  - `src/components/ProfileTab.tsx`: Removed hardcoded role-switching passcodes (`1234`, `5678`, `9999`, `LEC405`, `REP301`, `ADM001`, `PASSWORD`, etc.), static faculty emails/passwords, `localStorage` user bypass (`sovra_local_users`, `pharmalink_local_users`), and the client-side role-switcher modal. Replaced with a read-only server-enforced RBAC status card.

### 6. Secrets Hygiene & Deployment Topology
- **SEC-13 (Medium — OPEN — Tracked in M3/Backlog):**
  - `vercel.json` rewrites `/(.*)` to `/index.html`, which would intercept `/api/gemini/*` if deployed purely as a static Vercel site without serverless functions or a separate Express host.
  - `src/pages/SignUpPage.tsx` (owned by M3) should call `supabase.rpc('register_school_workspace', ...)` for the `"register_school"` flow after signup.
- **SEC-15 (Medium — OPEN — Tracked in Backlog):** `.env.example` and `src/supabaseClient.ts` contain a hardcoded Supabase project URL and `anon` key fallback. While `anon` keys are public-by-design when RLS is enabled, `.env.example` should use placeholder values (`YOUR_SUPABASE_URL`, `YOUR_SUPABASE_ANON_KEY`) and `src/supabaseClient.ts` should fail fast if env vars are missing.
- **SEC-16 (Low — OPEN — Tracked in Backlog):** `package.json` includes unused `bcryptjs` and `jsonwebtoken` (and `@types/bcryptjs`, `@types/jsonwebtoken`), which can be pruned to reduce bundle/dependency surface.
