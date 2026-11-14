import React, { useEffect, useRef } from "react";

export interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: "default" | "danger";
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  title,
  message,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  variant = "default",
  onConfirm,
  onCancel,
}) => {
  const cancelButtonRef = useRef<HTMLButtonElement>(null);
  const confirmButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    const previousFocus =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    confirmButtonRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopImmediatePropagation();
        onCancel();
        return;
      }

      if (e.key === "Tab") {
        const focusables = [cancelButtonRef.current, confirmButtonRef.current].filter(
          (el): el is HTMLButtonElement => Boolean(el)
        );
        if (focusables.length === 0) return;

        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey) {
          if (document.activeElement === first || !focusables.includes(document.activeElement as HTMLButtonElement)) {
            e.preventDefault();
            last.focus();
          }
        } else if (document.activeElement === last || !focusables.includes(document.activeElement as HTMLButtonElement)) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    // Capture phase ensures Escape is handled before parent modal/drawer listeners
    document.addEventListener("keydown", handleKeyDown, true);
    return () => {
      document.removeEventListener("keydown", handleKeyDown, true);
      if (previousFocus && previousFocus.isConnected) {
        previousFocus.focus();
      }
    };
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      aria-describedby="confirm-dialog-description"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
    >
      <div
        className="absolute inset-0"
        onClick={onCancel}
        aria-hidden="true"
      />
      <div className="relative z-10 w-full max-w-md border border-[var(--border)] bg-[var(--bg)] p-6 space-y-5 shadow-xl">
        <div className="space-y-1.5 border-b border-[var(--border)] pb-4">
          <h2
            id="confirm-dialog-title"
            className="font-sans text-lg font-bold text-[var(--ink)] tracking-[-0.02em]"
          >
            {title}
          </h2>
          <p
            id="confirm-dialog-description"
            className="text-xs text-[var(--ink-muted)] leading-relaxed"
          >
            {message}
          </p>
        </div>

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
          <button
            ref={cancelButtonRef}
            type="button"
            onClick={onCancel}
            className="min-h-[44px] sm:min-h-[38px] border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--ink)] text-[var(--ink)] px-4 py-2 text-xs font-semibold transition-colors cursor-pointer"
          >
            {cancelLabel}
          </button>
          <button
            ref={confirmButtonRef}
            type="button"
            onClick={onConfirm}
            className={`min-h-[44px] sm:min-h-[38px] px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
              variant === "danger"
                ? "bg-red-600 hover:bg-red-700 text-white"
                : "bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-contrast)]"
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
