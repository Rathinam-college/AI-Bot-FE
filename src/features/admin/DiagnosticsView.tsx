import React, { useCallback, useEffect, useState } from "react";
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  Cpu,
  Database,
  Eye,
  EyeOff,
  KeyRound,
  RefreshCw,
  Server,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { api, ApiError } from "@/lib/api";
import type { AiDiagnosticsResponse, BackendHealthResponse } from "@/types/api";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Skeleton,
  useToast,
} from "@/components/ui";

function formatTimestamp(val?: string | null): string {
  if (!val) return "—";
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return val;
  return d.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

export function DiagnosticsView() {
  const { isAdmin } = useAuth();
  const { showToast } = useToast();

  const [diag, setDiag] = useState<AiDiagnosticsResponse | null>(null);
  const [diagLoading, setDiagLoading] = useState(true);
  const [diagError, setDiagError] = useState<string | null>(null);

  const [health, setHealth] = useState<BackendHealthResponse | null>(null);
  const [healthLoading, setHealthLoading] = useState(true);
  const [healthError, setHealthError] = useState<string | null>(null);

  // Gemini API Key update form
  const [apiKey, setApiKey] = useState("");
  const [modelOverride, setModelOverride] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [savingKey, setSavingKey] = useState(false);

  const loadDiagnostics = useCallback(async () => {
    setDiagLoading(true);
    setDiagError(null);
    try {
      const res = await api.getAiDiagnostics();
      setDiag(res);
    } catch (err) {
      setDiagError(err instanceof ApiError ? err.message : "Failed to run AI diagnostics.");
    } finally {
      setDiagLoading(false);
    }
  }, []);

  const loadHealth = useCallback(async () => {
    setHealthLoading(true);
    setHealthError(null);
    try {
      const res = await api.health();
      setHealth(res);
    } catch (err) {
      setHealthError(err instanceof ApiError ? err.message : "Backend health check failed.");
    } finally {
      setHealthLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDiagnostics();
    void loadHealth();
  }, [loadDiagnostics, loadHealth]);

  const handleUpdateKey = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = apiKey.trim();
    if (trimmed.length < 15) {
      showToast("API key must be at least 15 characters.", "warning");
      return;
    }
    setSavingKey(true);
    try {
      const res = await api.updateGeminiKey({
        api_key: trimmed,
        model: modelOverride.trim() || undefined,
      });
      setDiag(res.diagnostics);
      setApiKey("");
      if (res.diagnostics?.api_working) {
        showToast("Gemini API key updated and verified live.", "success", "Key verified");
      } else {
        showToast(
          "Key saved, but live connectivity test returned a warning. Check diagnostics below.",
          "warning",
          "Saved with warning"
        );
      }
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Failed to update Gemini API key.";
      showToast(msg, "error", "Update failed");
    } finally {
      setSavingKey(false);
    }
  };

  // Support both TS interface fields and live ai_engine.py field names
  const sdkInstalled = Boolean(
    diag?.sdk_installed ?? diag?.["google_genai_sdk_installed"]
  );
  const sdkError =
    typeof diag?.["google_genai_sdk_error"] === "string"
      ? (diag["google_genai_sdk_error"] as string)
      : null;
  const keySource =
    diag?.key_env_var ||
    (typeof diag?.["key_source"] === "string" ? (diag["key_source"] as string) : "—");
  const restConn = diag?.rest_api_connectivity;
  const previewText =
    restConn?.response_preview ||
    (restConn && typeof (restConn as Record<string, unknown>).preview === "string"
      ? ((restConn as Record<string, unknown>).preview as string)
      : null);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
            <Activity className="h-5 w-5 text-indigo-500" />
            AI Diagnostics &amp; System Health
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Verify live Google Gemini API connectivity, manage keys, and monitor backend telemetry.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            loading={healthLoading}
            onClick={() => void loadHealth()}
            leftIcon={<Server className="h-3.5 w-3.5" />}
          >
            Refresh Health
          </Button>
          <Button
            variant="primary"
            size="sm"
            loading={diagLoading}
            onClick={() => void loadDiagnostics()}
            leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
          >
            Re-Check API
          </Button>
        </div>
      </div>

      {/* 1. Gemini AI Diagnostics Card */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-100 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <CardTitle>Gemini AI Connectivity Check</CardTitle>
              <CardDescription>Live probe against Google Generative Language REST API.</CardDescription>
            </div>
          </div>
          {!diagLoading && diag && (
            <Badge variant={diag.api_working ? "success" : "danger"} dot size="md">
              {diag.api_working ? "API Working" : diag.error_code || "Unavailable"}
            </Badge>
          )}
        </CardHeader>
        <CardContent className="space-y-4">
          {diagLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
            </div>
          ) : diagError ? (
            <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 p-4 text-xs text-rose-700 dark:text-rose-300">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-500" />
              <span>{diagError}</span>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-800/80 p-3.5">
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Masked Key</p>
                  <p className="mt-1 font-mono text-xs font-semibold text-slate-900 dark:text-slate-100">
                    {diag?.key_masked || "None"}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-800/80 p-3.5">
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Key Source</p>
                  <p className="mt-1 font-mono text-xs font-semibold text-slate-900 dark:text-slate-100">
                    {keySource || "—"}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-800/80 p-3.5">
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">google-genai SDK</p>
                  <div className="mt-1">
                    <Badge variant={sdkInstalled ? "success" : "warning"} dot size="sm">
                      {sdkInstalled ? "Installed" : "Missing"}
                    </Badge>
                  </div>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-800/80 p-3.5">
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">HTTP Status</p>
                  <p className="mt-1 font-mono text-xs font-semibold text-slate-900 dark:text-slate-100">
                    {restConn?.status_code ?? "—"}
                    {restConn?.model_used ? ` • ${restConn.model_used}` : ""}
                  </p>
                </div>
              </div>

              {sdkError && (
                <p className="text-xs text-amber-600 dark:text-amber-400">
                  SDK import notice: {sdkError}
                </p>
              )}

              {/* Candidate models */}
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <Cpu className="h-3.5 w-3.5 text-slate-400" />
                  Candidate Models
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {(diag?.candidate_models || []).map((m, idx) => (
                    <Badge key={m} variant={idx === 0 ? "primary" : "outline"} size="sm">
                      {m}
                      {idx === 0 ? " (primary)" : ""}
                    </Badge>
                  ))}
                </div>
              </div>

              {/* Connectivity preview */}
              <div
                className={`rounded-xl border p-3.5 text-xs ${
                  restConn?.success
                    ? "border-emerald-200 dark:border-emerald-500/30 bg-emerald-50/70 dark:bg-emerald-500/10 text-emerald-800 dark:text-emerald-300"
                    : "border-rose-200 dark:border-rose-500/30 bg-rose-50/70 dark:bg-rose-500/10 text-rose-800 dark:text-rose-300"
                }`}
              >
                <div className="flex items-center gap-2 font-semibold mb-1">
                  {restConn?.success ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                  ) : (
                    <AlertCircle className="h-4 w-4 text-rose-500 shrink-0" />
                  )}
                  <span>
                    {restConn?.success ? "Live REST Probe Succeeded" : "Live REST Probe Failed"}
                  </span>
                </div>
                <p className="font-mono text-[11px] break-words whitespace-pre-wrap">
                  {restConn?.success
                    ? previewText || "PING_OK"
                    : restConn?.error || "No connectivity details returned."}
                </p>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* 2. Update Gemini API Key Form */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-100 dark:bg-amber-500/15 text-amber-600 dark:text-amber-400">
              <KeyRound className="h-4 w-4" />
            </div>
            <div>
              <CardTitle>Update Gemini API Key</CardTitle>
              <CardDescription>
                Persists GEMINI_API_KEY to backend .env and immediately re-runs connectivity checks.
              </CardDescription>
            </div>
          </div>
          {!isAdmin && <Badge variant="warning">Admin only</Badge>}
        </CardHeader>
        <CardContent>
          <form onSubmit={(e) => void handleUpdateKey(e)} className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
            <div className="md:col-span-2">
              <Input
                label="New Gemini API Key"
                type={showKey ? "text" : "password"}
                placeholder="AIzaSy..."
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                disabled={!isAdmin || savingKey}
                rightElement={
                  <button
                    type="button"
                    onClick={() => setShowKey((p) => !p)}
                    className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                    aria-label="Toggle API key visibility"
                  >
                    {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                }
                required
              />
            </div>
            <Input
              label="Model Override (optional)"
              placeholder="gemini-flash-lite-latest"
              value={modelOverride}
              onChange={(e) => setModelOverride(e.target.value)}
              disabled={!isAdmin || savingKey}
            />
            <div className="md:col-span-3 flex items-center justify-between gap-3">
              <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                Keys are never stored in browser localStorage and are masked on display.
              </p>
              <Button
                type="submit"
                size="sm"
                loading={savingKey}
                disabled={!isAdmin || apiKey.trim().length < 15}
                leftIcon={<KeyRound className="h-3.5 w-3.5" />}
              >
                Save &amp; Verify Key
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* 3. Live Backend /health Telemetry */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-100 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
              <Server className="h-4 w-4" />
            </div>
            <div>
              <CardTitle>Backend Telemetry (/health)</CardTitle>
              <CardDescription>Live FastAPI runtime, database engine, and module status.</CardDescription>
            </div>
          </div>
          {!healthLoading && health && (
            <Badge variant={health.status === "healthy" ? "success" : "warning"} dot>
              {health.status}
            </Badge>
          )}
        </CardHeader>
        <CardContent className="space-y-4">
          {healthLoading ? (
            <Skeleton className="h-28 w-full" />
          ) : healthError ? (
            <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 p-4 text-xs text-rose-700 dark:text-rose-300">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-500" />
              <span>{healthError}</span>
            </div>
          ) : health ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-800/80 p-3.5">
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Service</p>
                  <p className="mt-1 text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                    {health.service}
                  </p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {health.architecture} • Port {health.port}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-800/80 p-3.5">
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
                    <Database className="h-3 w-3" /> Database Engine
                  </p>
                  <p className="mt-1 text-xs font-semibold uppercase text-slate-900 dark:text-slate-100">
                    {health.database?.engine || "—"}
                  </p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {health.database?.name} ({health.database?.host}
                    {health.database?.port ? `:${health.database.port}` : ""})
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-800/80 p-3.5">
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">DB Connection</p>
                  <div className="mt-1.5">
                    <Badge variant={health.database?.connected ? "success" : "danger"} dot size="sm">
                      {health.database?.connected ? "Connected" : "Disconnected"}
                    </Badge>
                  </div>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-800/80 p-3.5">
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Last Telemetry</p>
                  <p className="mt-1 text-xs font-medium text-slate-900 dark:text-slate-100">
                    {formatTimestamp(health.timestamp)}
                  </p>
                </div>
              </div>

              {health.modules && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Active Backend Modules
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                    {Object.entries(health.modules).map(([mod, status]) => (
                      <div
                        key={mod}
                        className="flex items-center justify-between gap-2 rounded-lg border border-slate-200/70 dark:border-slate-800 px-3 py-2 text-xs"
                      >
                        <span className="text-slate-700 dark:text-slate-300 capitalize">
                          {mod.replace(/_/g, " ")}
                        </span>
                        <Badge variant="success" size="sm">
                          {status.replace(/_/g, " ")}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
