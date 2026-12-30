import { ArrowUpRight, Database, Sparkles } from "lucide-react";
import { cn } from "@/lib/cn";
import { CAMPUS_PROMPT_GROUPS } from "./constants";

interface EmptyStatePromptsProps {
  onSelectPrompt: (prompt: string) => void;
  disabled?: boolean;
}

export function EmptyStatePrompts({ onSelectPrompt, disabled = false }: EmptyStatePromptsProps) {
  return (
    <div className="flex flex-col items-center justify-center min-h-full px-4 py-8 sm:py-12 max-w-4xl mx-auto">
      {/* Hero Icon & Title */}
      <div className="flex flex-col items-center text-center mb-8">
        <div className="relative mb-4">
          <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-indigo-500 via-indigo-600 to-violet-600 flex items-center justify-center shadow-lg shadow-indigo-500/25">
            <Sparkles className="h-7 w-7 text-white" />
          </div>
          <span className="absolute -bottom-1 -right-1 h-5 w-5 rounded-full bg-emerald-500 border-2 border-white dark:border-[#090d16] flex items-center justify-center">
            <Database className="h-2.5 w-2.5 text-white" />
          </span>
        </div>

        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
          Campus AI Intelligence Assistant
        </h2>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400 max-w-xl leading-relaxed">
          Ask questions grounded directly in your synchronized campus database covering{" "}
          <span className="font-medium text-sky-600 dark:text-sky-400">CCTV & Safety</span>,{" "}
          <span className="font-medium text-emerald-600 dark:text-emerald-400">Food & Catering</span>, and{" "}
          <span className="font-medium text-amber-600 dark:text-amber-400">Transport Fleet</span>.
        </p>
      </div>

      {/* Grouped Suggestion Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 w-full">
        {CAMPUS_PROMPT_GROUPS.map((group) => {
          const Icon = group.icon;
          return (
            <div
              key={group.id}
              className={cn(
                "rounded-2xl border bg-white/90 dark:bg-[#0f1623]/90 p-4 flex flex-col transition-all duration-200 shadow-sm",
                group.accentClass
              )}
            >
              <div className="flex items-center gap-3 mb-3.5">
                <div
                  className={cn(
                    "h-9 w-9 rounded-xl flex items-center justify-center shrink-0",
                    group.iconBgClass
                  )}
                >
                  <Icon className="h-4.5 w-4.5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                    {group.title}
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {group.subtitle}
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-2 flex-1">
                {group.prompts.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    disabled={disabled}
                    onClick={() => onSelectPrompt(item.prompt)}
                    className={cn(
                      "group text-left rounded-xl px-3 py-2.5 border border-slate-100 dark:border-slate-800/80",
                      "bg-slate-50/70 dark:bg-slate-900/50 hover:bg-white dark:hover:bg-slate-800/80",
                      "hover:border-indigo-200 dark:hover:border-indigo-500/30 hover:shadow-sm",
                      "transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed"
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-slate-800 dark:text-slate-200 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                        {item.label}
                      </span>
                      <ArrowUpRight className="h-3.5 w-3.5 text-slate-400 group-hover:text-indigo-500 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0" />
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 leading-snug">
                      {item.prompt}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Footer Hint */}
      <p className="mt-6 text-[11px] text-slate-400 dark:text-slate-500 text-center">
        Press <kbd className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-mono text-[10px]">Enter</kbd> to send or{" "}
        <kbd className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-mono text-[10px]">Shift + Enter</kbd> for a new line.
      </p>
    </div>
  );
}
