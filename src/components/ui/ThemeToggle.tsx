import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/context/ThemeContext";
import { cn } from "@/lib/cn";

export interface ThemeToggleProps {
  className?: string;
}

/**
 * Animated Day / Night pill toggle switch with sky/clouds (light)
 * and starry night sky/moon (dark).
 */
export function ThemeToggle({ className }: ThemeToggleProps) {
  const { isDark, toggleTheme } = useTheme();

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label={isDark ? "Switch to day (light) mode" : "Switch to night (dark) mode"}
      title={isDark ? "Night mode — click for Day mode" : "Day mode — click for Night mode"}
      onClick={toggleTheme}
      className={cn(
        "relative inline-flex h-8 w-[60px] shrink-0 items-center rounded-full p-1 transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#0c121e]",
        isDark
          ? "bg-gradient-to-r from-[#0f172a] via-[#1e293b] to-[#312e81] border border-slate-700/90 shadow-inner"
          : "bg-gradient-to-r from-sky-400 via-sky-300 to-blue-400 border border-sky-300 shadow-inner",
        className
      )}
    >
      {/* Night Stars (visible in dark mode) */}
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-0 overflow-hidden rounded-full transition-opacity duration-300",
          isDark ? "opacity-100" : "opacity-0"
        )}
      >
        <span className="absolute left-2.5 top-2 h-1 w-1 rounded-full bg-white/90" />
        <span className="absolute left-5 top-4 h-0.5 w-0.5 rounded-full bg-white/80" />
        <span className="absolute left-3.5 top-5.5 h-0.5 w-0.5 rounded-full bg-indigo-200/90" />
      </span>

      {/* Day Clouds (visible in light mode) */}
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-0 overflow-hidden rounded-full transition-opacity duration-300",
          isDark ? "opacity-0" : "opacity-100"
        )}
      >
        <span className="absolute right-2.5 top-2.5 h-1.5 w-3.5 rounded-full bg-white/80 blur-[0.3px]" />
        <span className="absolute right-4 bottom-1.5 h-1 w-2.5 rounded-full bg-white/70 blur-[0.3px]" />
      </span>

      {/* Sliding Sun / Moon Thumb */}
      <span
        className={cn(
          "relative z-10 flex h-6 w-6 items-center justify-center rounded-full shadow-md transition-all duration-300 ease-out",
          isDark
            ? "translate-x-[28px] bg-slate-100 text-indigo-900 shadow-indigo-500/40"
            : "translate-x-0 bg-amber-300 text-amber-800 shadow-amber-400/60"
        )}
      >
        {isDark ? (
          <Moon className="h-3.5 w-3.5 fill-indigo-900/20" />
        ) : (
          <Sun className="h-3.5 w-3.5 fill-amber-500/40" />
        )}
      </span>
    </button>
  );
}
