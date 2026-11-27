import React, { useEffect, useState } from "react";
import { useWorkspace } from "./WorkspaceContext";
import { ThemeSegmentedToggle } from "../theme-segmented-toggle";
import { supabase } from "../../supabaseClient";

const ACADEMIC_YEARS = ["Year 1", "Year 2", "Year 3", "Year 4", "Year 5", "All Years"];

export const SettingsView: React.FC = () => {
  const {
    currentUser,
    activeSchool,
    availableSchools,
    switchSchool,
    updateCurrentUserProfile,
    onSignOut,
    requestConfirmation,
  } = useWorkspace();

  const [name, setName] = useState(currentUser?.name || "");
  const [studentId, setStudentId] = useState(currentUser?.studentId || "");
  const [academicYear, setAcademicYear] = useState(currentUser?.academicYear || "Year 1");
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileNotice, setProfileNotice] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);

  const [emailNotifications, setEmailNotifications] = useState<boolean>(() => {
    try {
      return localStorage.getItem("sovra-notify-email") !== "false";
    } catch {
      return true;
    }
  });
  const [compactTables, setCompactTables] = useState<boolean>(() => {
    try {
      return localStorage.getItem("sovra-compact-tables") === "true";
    } catch {
      return false;
    }
  });

  const [resetStatus, setResetStatus] = useState<string | null>(null);
  const [resetLoading, setResetLoading] = useState(false);

  useEffect(() => {
    setName(currentUser?.name || "");
    setStudentId(currentUser?.studentId || "");
    setAcademicYear(currentUser?.academicYear || "Year 1");
  }, [currentUser?.name, currentUser?.studentId, currentUser?.academicYear]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileNotice(null);
    setProfileError(null);

    const cleanName = name.trim();
    const cleanId = studentId.trim();
    if (!cleanName) {
      setProfileError("Please enter your full name.");
      return;
    }

    const ok = await requestConfirmation({
      title: "Save Profile Changes?",
      message: `Update your campus profile details for ${activeSchool.name}?`,
      confirmLabel: "Save Changes",
    });
    if (!ok) return;

    setSavingProfile(true);
    try {
      await updateCurrentUserProfile({
        name: cleanName,
        academic_year: academicYear,
        student_id: cleanId || undefined,
      });
      setProfileNotice("Your profile details have been saved.");
    } catch (err: any) {
      setProfileError(err?.message || "Unable to update profile.");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleToggleEmailNotifications = async () => {
    const next = !emailNotifications;
    const ok = await requestConfirmation({
      title: next ? "Enable Course Updates?" : "Disable Course Updates?",
      message: next
        ? "Receive notifications when new syllabi or lecture notes are verified."
        : "Pause notifications for newly verified course materials.",
      confirmLabel: next ? "Enable" : "Disable",
    });
    if (!ok) return;

    setEmailNotifications(next);
    try {
      localStorage.setItem("sovra-notify-email", String(next));
    } catch {
      // Ignore storage errors
    }
  };

  const handleToggleCompactTables = async () => {
    const next = !compactTables;
    const ok = await requestConfirmation({
      title: next ? "Switch to Compact Rows?" : "Switch to Standard Rows?",
      message: next
        ? "Use tighter row spacing when browsing course and document tables."
        : "Restore standard row spacing across course and document tables.",
      confirmLabel: next ? "Use Compact" : "Use Standard",
    });
    if (!ok) return;

    setCompactTables(next);
    try {
      localStorage.setItem("sovra-compact-tables", String(next));
      window.dispatchEvent(new CustomEvent("sovra-compact-tables-changed", { detail: next }));
    } catch {
      // Ignore storage errors
    }
  };

  const handlePasswordReset = async () => {
    if (!currentUser?.email) return;
    const ok = await requestConfirmation({
      title: "Send Password Reset Email?",
      message: `Send a password recovery link to ${currentUser.email}?`,
      confirmLabel: "Send Reset Link",
    });
    if (!ok) return;

    setResetLoading(true);
    setResetStatus(null);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(currentUser.email, {
        redirectTo: `${window.location.origin}/login`,
      });
      if (error) throw error;
      setResetStatus(`Password recovery link sent to ${currentUser.email}.`);
    } catch (err: any) {
      setResetStatus(err?.message || "Unable to send password recovery email.");
    } finally {
      setResetLoading(false);
    }
  };

  return (
    <div className="space-y-8 max-w-3xl">
      {/* Header */}
      <div className="border-b border-[var(--border)] pb-6">
        <h1 className="font-sans text-3xl sm:text-4xl font-bold text-[var(--ink)] tracking-[-0.03em]">
          Settings
        </h1>
        <p className="text-xs sm:text-sm text-[var(--ink-muted)] mt-1">
          Manage your profile, appearance, campus workspace preferences, and account security.
        </p>
      </div>

      {/* Appearance Section */}
      <section className="border border-[var(--border)] bg-[var(--bg)] p-6 space-y-4">
        <div className="space-y-1">
          <h2 className="font-sans text-base font-bold text-[var(--ink)]">
            Appearance
          </h2>
          <p className="text-xs text-[var(--ink-muted)]">
            Choose between System default, Pure White light mode, or Pure Black dark mode.
          </p>
        </div>

        <div className="max-w-sm">
          <ThemeSegmentedToggle />
        </div>
      </section>

      {/* Account & Profile Section */}
      <section className="border border-[var(--border)] bg-[var(--bg)] p-6 space-y-5">
        <div className="space-y-1 border-b border-[var(--border)] pb-4">
          <h2 className="font-sans text-base font-bold text-[var(--ink)]">
            Profile &amp; Academic Details
          </h2>
          <p className="text-xs text-[var(--ink-muted)]">
            Update how your name and academic details appear across {activeSchool.name}.
          </p>
        </div>

        {profileError && (
          <div role="alert" className="border border-red-600/40 bg-[var(--surface)] px-4 py-3 text-xs text-red-600 dark:text-red-400">
            {profileError}
          </div>
        )}

        {profileNotice && (
          <div role="status" className="border border-[var(--accent)] bg-[var(--surface)] px-4 py-3 text-xs text-[var(--ink)]">
            {profileNotice}
          </div>
        )}

        <form onSubmit={handleSaveProfile} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="settings-name" className="block font-semibold text-[var(--ink)] mb-1.5">
                Full Name
              </label>
              <input
                id="settings-name"
                type="text"
                value={name}
                disabled={savingProfile}
                onChange={(e) => setName(e.target.value)}
                className="w-full min-h-[44px] sm:min-h-[38px] border border-[var(--border)] bg-[var(--surface)] text-[var(--ink)] px-3 py-2 outline-none focus:border-[var(--accent)] disabled:opacity-60"
              />
            </div>

            <div>
              <label htmlFor="settings-email" className="block font-semibold text-[var(--ink)] mb-1.5">
                Institutional Email
              </label>
              <input
                id="settings-email"
                type="email"
                value={currentUser?.email || ""}
                disabled
                className="w-full min-h-[44px] sm:min-h-[38px] border border-[var(--border)] bg-[var(--surface)] text-[var(--ink-muted)] px-3 py-2 opacity-75 cursor-not-allowed"
              />
            </div>

            <div>
              <label htmlFor="settings-student-id" className="block font-semibold text-[var(--ink)] mb-1.5">
                Student / Staff ID
              </label>
              <input
                id="settings-student-id"
                type="text"
                value={studentId}
                disabled={savingProfile}
                onChange={(e) => setStudentId(e.target.value)}
                className="w-full min-h-[44px] sm:min-h-[38px] border border-[var(--border)] bg-[var(--surface)] text-[var(--ink)] px-3 py-2 tabular-nums outline-none focus:border-[var(--accent)] disabled:opacity-60"
              />
            </div>

            <div>
              <label htmlFor="settings-year" className="block font-semibold text-[var(--ink)] mb-1.5">
                Academic Year
              </label>
              <select
                id="settings-year"
                value={academicYear}
                disabled={savingProfile}
                onChange={(e) => setAcademicYear(e.target.value)}
                className="w-full min-h-[44px] sm:min-h-[38px] border border-[var(--border)] bg-[var(--surface)] text-[var(--ink)] px-3 py-2 outline-none focus:border-[var(--accent)] disabled:opacity-60"
              >
                {ACADEMIC_YEARS.map((yr) => (
                  <option key={yr} value={yr}>
                    {yr}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={savingProfile}
              className="min-h-[44px] sm:min-h-[38px] bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-contrast)] px-5 py-2 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60"
            >
              {savingProfile ? "Saving..." : "Save Profile Changes"}
            </button>
          </div>
        </form>
      </section>

      {/* Campus & Preferences Section */}
      <section className="border border-[var(--border)] bg-[var(--bg)] p-6 space-y-5">
        <div className="space-y-1 border-b border-[var(--border)] pb-4">
          <h2 className="font-sans text-base font-bold text-[var(--ink)]">
            Workspace &amp; Notifications
          </h2>
          <p className="text-xs text-[var(--ink-muted)]">
            Switch between available university campuses and configure workspace preferences.
          </p>
        </div>

        {availableSchools.length > 1 && (
          <div className="space-y-1.5 text-xs">
            <label htmlFor="settings-school" className="block font-semibold text-[var(--ink)]">
              Campus Workspace
            </label>
            <select
              id="settings-school"
              value={activeSchool.id}
              onChange={async (e) => {
                const nextId = e.target.value;
                const target = availableSchools.find((s) => s.id === nextId);
                const ok = await requestConfirmation({
                  title: "Switch Campus Workspace?",
                  message: `Switch your active workspace view to ${target?.name || "the selected university"}?`,
                  confirmLabel: "Switch Campus",
                });
                if (ok) switchSchool(nextId);
              }}
              className="w-full sm:max-w-sm min-h-[44px] sm:min-h-[38px] border border-[var(--border)] bg-[var(--surface)] text-[var(--ink)] px-3 py-2 outline-none focus:border-[var(--accent)]"
            >
              {availableSchools.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.code})
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="space-y-3 text-xs">
          <div className="flex items-center justify-between gap-4 border border-[var(--border)] bg-[var(--surface)] p-3.5">
            <div>
              <div id="pref-updates-label" className="font-semibold text-[var(--ink)]">
                Course &amp; Document Updates
              </div>
              <div className="text-[var(--ink-muted)]">
                Receive notifications when new syllabi or lecture notes are verified.
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={emailNotifications}
              aria-labelledby="pref-updates-label"
              onClick={handleToggleEmailNotifications}
              className={`min-h-[36px] px-3 py-1.5 border text-xs font-semibold transition-colors cursor-pointer shrink-0 ${
                emailNotifications
                  ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-contrast)]"
                  : "border-[var(--border)] bg-[var(--bg)] text-[var(--ink-muted)]"
              }`}
            >
              {emailNotifications ? "Enabled" : "Disabled"}
            </button>
          </div>

          <div className="flex items-center justify-between gap-4 border border-[var(--border)] bg-[var(--surface)] p-3.5">
            <div>
              <div id="pref-compact-label" className="font-semibold text-[var(--ink)]">
                Compact Ledger Rows
              </div>
              <div className="text-[var(--ink-muted)]">
                Use tighter row spacing when browsing large course and document tables.
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={compactTables}
              aria-labelledby="pref-compact-label"
              onClick={handleToggleCompactTables}
              className={`min-h-[36px] px-3 py-1.5 border text-xs font-semibold transition-colors cursor-pointer shrink-0 ${
                compactTables
                  ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-contrast)]"
                  : "border-[var(--border)] bg-[var(--bg)] text-[var(--ink-muted)]"
              }`}
            >
              {compactTables ? "Compact" : "Standard"}
            </button>
          </div>
        </div>
      </section>

      {/* Security & Session Section */}
      <section className="border border-[var(--border)] bg-[var(--bg)] p-6 space-y-4">
        <div className="space-y-1">
          <h2 className="font-sans text-base font-bold text-[var(--ink)]">
            Security &amp; Session
          </h2>
          <p className="text-xs text-[var(--ink-muted)]">
            Send a password recovery link to your institutional email or sign out of this device.
          </p>
        </div>

        {resetStatus && (
          <div role="status" className="border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-xs text-[var(--ink)]">
            {resetStatus}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={resetLoading || !currentUser?.email}
            onClick={handlePasswordReset}
            className="min-h-[44px] sm:min-h-[38px] border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--ink)] px-4 py-2 text-xs font-semibold text-[var(--ink)] transition-colors cursor-pointer disabled:opacity-50"
          >
            {resetLoading ? "Sending link..." : "Send Password Reset Email"}
          </button>

          {onSignOut && (
            <button
              type="button"
              onClick={async () => {
                const ok = await requestConfirmation({
                  title: "Sign out of Sovra?",
                  message: "You will be signed out of your current campus session on this device.",
                  confirmLabel: "Sign Out",
                  variant: "danger",
                });
                if (ok) onSignOut();
              }}
              className="min-h-[44px] sm:min-h-[38px] border border-[var(--border)] bg-[var(--surface)] hover:border-red-600/60 px-4 py-2 text-xs font-semibold text-red-600 dark:text-red-400 transition-colors cursor-pointer"
            >
              Sign Out
            </button>
          )}
        </div>
      </section>
    </div>
  );
};
