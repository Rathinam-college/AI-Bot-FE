import React, { useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  Bot,
  Eye,
  EyeOff,
  Lock,
  ShieldCheck,
  Sparkles,
  User as UserIcon,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { ApiError } from "@/lib/api";
import { Badge, Button, Input, ThemeToggle, useToast } from "@/components/ui";

export interface LoginViewProps {
  onSuccess?: () => void;
}

export function LoginView({ onSuccess }: LoginViewProps) {
  const { login } = useAuth();
  const { showToast } = useToast();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedUser = username.trim();
    if (!trimmedUser || !password) {
      setError("Please enter both your username and password.");
      return;
    }

    setError(null);
    setLoading(true);
    try {
      const user = await login(trimmedUser, password);
      showToast(`Welcome back, ${user.full_name || user.username}.`, "success", "Signed in");
      onSuccess?.();
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.message
          : "Unable to sign in. Please verify your credentials and try again.";
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-slate-50 dark:bg-[#070b14] text-slate-900 dark:text-slate-100 flex items-center justify-center p-4 sm:p-6">
      {/* Subtle ambient background accents */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 -left-32 h-96 w-96 rounded-full bg-indigo-500/15 dark:bg-indigo-500/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-cyan-500/15 dark:bg-cyan-500/15 blur-3xl"
      />

      {/* Day / Night toggle floating top-right */}
      <ThemeToggle className="absolute top-4 right-4 sm:top-6 sm:right-6" />

      <div className="relative z-10 w-full max-w-[440px]">
        {/* Brand header */}
        <div className="flex flex-col items-center text-center mb-6">
          <div className="relative mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-cyan-500 text-white shadow-lg shadow-indigo-500/25">
            <Bot className="h-7 w-7" />
            <span className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-white dark:bg-[#070b14] border border-slate-200 dark:border-slate-800">
              <Sparkles className="h-2.5 w-2.5 text-indigo-500" />
            </span>
          </div>
          <Badge variant="primary" size="sm" dot className="mb-2">
            Rathinam Campus Operations
          </Badge>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Campus AI Assistant
          </h1>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400 max-w-xs">
            Sign in to access unified CCTV, Food, and Transport analytics and AI intelligence.
          </p>
        </div>

        {/* Sign-in card */}
        <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800/90 bg-white/95 dark:bg-[#0f1623]/95 backdrop-blur-xl shadow-xl shadow-slate-900/[0.06] dark:shadow-black/40 p-6 sm:p-7">
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 px-3.5 py-3 text-xs text-rose-700 dark:text-rose-300"
              >
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-500" />
                <span className="leading-relaxed">{error}</span>
              </div>
            )}

            <Input
              label="Username"
              name="username"
              type="text"
              autoComplete="username"
              autoFocus
              placeholder="Enter your username"
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
                if (error) setError(null);
              }}
              leftIcon={<UserIcon className="h-4 w-4" />}
              disabled={loading}
              required
            />

            <Input
              label="Password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (error) setError(null);
              }}
              leftIcon={<Lock className="h-4 w-4" />}
              rightElement={
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="p-1 rounded-md text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              }
              disabled={loading}
              required
            />

            <div className="pt-2">
              <Button
                type="submit"
                size="lg"
                className="w-full"
                loading={loading}
                rightIcon={<ArrowRight className="h-4 w-4" />}
              >
                {loading ? "Signing in..." : "Sign in"}
              </Button>
            </div>
          </form>

          <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
            <span>Role-based session authentication &bull; Audit logged</span>
          </div>
        </div>

        <p className="mt-5 text-center text-[11px] text-slate-400 dark:text-slate-500">
          Consolidated FastAPI &bull; PostgreSQL &bull; Google Gemini Grounded AI
        </p>
      </div>
    </div>
  );
}
