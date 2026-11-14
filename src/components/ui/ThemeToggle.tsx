import React, { useEffect, useState } from "react";
import { useTheme } from "next-themes";

export const ThemeToggle: React.FC<{ className?: string }> = ({ className = "" }) => {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isDark = mounted && resolvedTheme === "dark";

  const toggleTheme = () => {
    setTheme(isDark ? "light" : "dark");
  };

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? "Switch to Pure White light mode" : "Switch to Pure Black dark mode"}
      title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
      className={`inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium tracking-tight border border-[var(--border)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--accent)] transition-colors duration-150 cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${className}`}
    >
      <span
        aria-hidden="true"
        className="w-2.5 h-2.5 rounded-full border border-[var(--ink)] transition-colors duration-150"
        style={{ backgroundColor: isDark ? "var(--ink)" : "transparent" }}
      />
      <span className="font-sans">
        {isDark ? "DARK" : "LIGHT"}
      </span>
    </button>
  );
};

export default ThemeToggle;
