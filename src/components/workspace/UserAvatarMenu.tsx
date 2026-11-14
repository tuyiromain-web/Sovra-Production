import React, { useEffect, useRef, useState } from "react";
import { ChevronDown, Home, LogOut, Settings } from "lucide-react";
import { useWorkspace } from "./WorkspaceContext";
import { ThemeSegmentedToggle } from "../theme-segmented-toggle";

export const UserAvatarMenu: React.FC = () => {
  const { currentUser, setActiveTab, onNavigateToLanding, onSignOut, requestConfirmation } = useWorkspace();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const initials = (currentUser?.name || "Member")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("");

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-controls="user-avatar-popover"
        aria-label="Open user menu"
        className="min-h-[44px] sm:min-h-[38px] inline-flex items-center gap-2.5 border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--ink)] px-2.5 py-1.5 text-xs transition-colors cursor-pointer"
      >
        {currentUser?.avatarUrl ? (
          <img
            src={currentUser.avatarUrl}
            alt={currentUser.name}
            className="w-7 h-7 object-cover border border-[var(--border)]"
          />
        ) : (
          <span className="w-7 h-7 bg-[var(--accent)] text-[var(--accent-contrast)] font-semibold text-[11px] flex items-center justify-center shrink-0">
            {initials || "U"}
          </span>
        )}
        <span className="hidden sm:inline font-medium text-[var(--ink)] max-w-[140px] truncate">
          {currentUser?.name || "Campus Member"}
        </span>
        <ChevronDown className="w-3.5 h-3.5 text-[var(--ink-muted)]" />
      </button>

      {open && (
        <div
          id="user-avatar-popover"
          className="absolute right-0 mt-1.5 w-72 border border-[var(--border)] bg-[var(--bg)] shadow-sm z-50 divide-y divide-[var(--border)]"
        >
          {/* User Identity */}
          <div className="p-4 space-y-1">
            <div className="text-xs font-semibold text-[var(--ink)] truncate">
              {currentUser?.name || "Campus Member"}
            </div>
            <div className="text-[11px] text-[var(--ink-muted)] truncate">
              {currentUser?.email || "Authenticated session"}
            </div>
            {currentUser?.role && (
              <div className="text-[11px] text-[var(--ink-muted)] pt-0.5">
                {currentUser.role} &bull; {currentUser.academicYear}
              </div>
            )}
          </div>

          {/* Theme Divider + 3-Way Segmented Toggle */}
          <div className="p-3 space-y-2">
            <div className="px-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              Theme
            </div>
            <ThemeSegmentedToggle />
          </div>

          {/* Actions */}
          <div className="p-2 space-y-1 text-xs">
            <button
              type="button"
              onClick={() => {
                setActiveTab("settings");
                setOpen(false);
              }}
              className="w-full min-h-[40px] flex items-center gap-2.5 px-3 py-2 text-left text-[var(--ink)] hover:bg-[var(--surface)] transition-colors cursor-pointer"
            >
              <Settings className="w-3.5 h-3.5 text-[var(--ink-muted)]" />
              <span>Settings</span>
            </button>

            <button
              type="button"
              onClick={async () => {
                setOpen(false);
                const ok = await requestConfirmation({
                  title: "Return to Home Page?",
                  message: "You are about to leave the campus workspace and return to the Sovra landing page.",
                  confirmLabel: "Go to Home Page",
                });
                if (ok) onNavigateToLanding();
              }}
              className="w-full min-h-[40px] flex items-center gap-2.5 px-3 py-2 text-left text-[var(--ink)] hover:bg-[var(--surface)] transition-colors cursor-pointer"
            >
              <Home className="w-3.5 h-3.5 text-[var(--ink-muted)]" />
              <span>Home Page</span>
            </button>

            {onSignOut && (
              <button
                type="button"
                onClick={async () => {
                  setOpen(false);
                  const ok = await requestConfirmation({
                    title: "Sign out of Sovra?",
                    message: "You will be signed out of your current campus session on this device.",
                    confirmLabel: "Sign Out",
                    variant: "danger",
                  });
                  if (ok) onSignOut();
                }}
                className="w-full min-h-[40px] flex items-center gap-2.5 px-3 py-2 text-left text-red-600 dark:text-red-400 hover:bg-[var(--surface)] transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
