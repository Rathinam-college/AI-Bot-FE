import React, { createContext, useCallback, useContext, useState } from "react";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import { cn } from "@/lib/cn";

export type ToastType = "success" | "error" | "info" | "warning";

export interface ToastItem {
  id: string;
  message: string;
  type: ToastType;
  title?: string;
}

interface ToastContextValue {
  toasts: ToastItem[];
  showToast: (message: string, type?: ToastType, title?: string) => void;
  dismissToast: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, type: ToastType = "info", title?: string) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-4), { id, message, type, title }]);
      window.setTimeout(() => {
        dismissToast(id);
      }, 4500);
    },
    [dismissToast]
  );

  return (
    <ToastContext.Provider value={{ toasts, showToast, dismissToast }}>
      {children}
      <div
        className="fixed bottom-4 right-4 z-[60] flex flex-col gap-2.5 w-full max-w-sm pointer-events-none px-4 sm:px-0"
        aria-live="polite"
      >
        {toasts.map((toast) => {
          const Icon =
            toast.type === "success"
              ? CheckCircle2
              : toast.type === "error" || toast.type === "warning"
              ? AlertCircle
              : Info;
          return (
            <div
              key={toast.id}
              className={cn(
                "pointer-events-auto flex items-start gap-3 p-3.5 rounded-xl border shadow-lg backdrop-blur-md transition-all",
                toast.type === "success" &&
                  "bg-white/95 dark:bg-slate-900/95 border-emerald-200 dark:border-emerald-500/30 text-slate-900 dark:text-slate-100",
                toast.type === "error" &&
                  "bg-white/95 dark:bg-slate-900/95 border-rose-200 dark:border-rose-500/30 text-slate-900 dark:text-slate-100",
                toast.type === "warning" &&
                  "bg-white/95 dark:bg-slate-900/95 border-amber-200 dark:border-amber-500/30 text-slate-900 dark:text-slate-100",
                toast.type === "info" &&
                  "bg-white/95 dark:bg-slate-900/95 border-indigo-200 dark:border-indigo-500/30 text-slate-900 dark:text-slate-100"
              )}
            >
              <Icon
                className={cn(
                  "h-4.5 w-4.5 shrink-0 mt-0.5",
                  toast.type === "success" && "text-emerald-500",
                  toast.type === "error" && "text-rose-500",
                  toast.type === "warning" && "text-amber-500",
                  toast.type === "info" && "text-indigo-500"
                )}
              />
              <div className="flex-1 min-w-0">
                {toast.title && <p className="text-xs font-semibold mb-0.5">{toast.title}</p>}
                <p className="text-xs text-slate-700 dark:text-slate-300 leading-snug">
                  {toast.message}
                </p>
              </div>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 shrink-0"
                aria-label="Dismiss notification"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return ctx;
}
