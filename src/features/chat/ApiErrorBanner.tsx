import { useState } from "react";
import { AlertTriangle, CheckCircle2, KeyRound, RefreshCw, ShieldAlert, X } from "lucide-react";
import { Badge, Button, Input, Modal, useToast } from "@/components/ui";
import { api } from "@/lib/api";
import type { AiDiagnosticsResponse } from "@/types/api";

export interface ChatApiErrorInfo {
  title: string;
  message: string;
  errorCode: string;
}

interface ApiErrorBannerProps {
  error: ChatApiErrorInfo;
  isAdmin: boolean;
  isChecking: boolean;
  onRecheck: () => void;
  onOpenUpdateKey: () => void;
  onDismiss: () => void;
}

export function ApiErrorBanner({
  error,
  isAdmin,
  isChecking,
  onRecheck,
  onOpenUpdateKey,
  onDismiss,
}: ApiErrorBannerProps) {
  const isKeyError =
    error.errorCode === "GEMINI_API_KEY_INVALID" ||
    error.errorCode === "GEMINI_API_KEY_MISSING" ||
    error.errorCode === "GEMINI_QUOTA_EXCEEDED";

  return (
    <div
      role="alert"
      className="mx-3 sm:mx-5 mt-3 rounded-2xl border border-rose-200 dark:border-rose-500/30 bg-rose-50/90 dark:bg-rose-500/10 p-3.5 shadow-sm"
    >
      <div className="flex items-start gap-3">
        <div className="h-9 w-9 rounded-xl bg-rose-100 dark:bg-rose-500/20 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0 mt-0.5">
          {isKeyError ? (
            <KeyRound className="h-4.5 w-4.5" />
          ) : (
            <AlertTriangle className="h-4.5 w-4.5" />
          )}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h4 className="text-xs font-semibold text-rose-900 dark:text-rose-200">
              {error.title}
            </h4>
            <Badge variant="danger" size="sm" className="font-mono text-[10px] py-0 px-2">
              {error.errorCode}
            </Badge>
          </div>
          <p className="mt-1 text-xs text-rose-800/90 dark:text-rose-300/90 leading-relaxed break-words">
            {error.message}
          </p>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="xs"
              loading={isChecking}
              onClick={onRecheck}
              leftIcon={<RefreshCw className="h-3 w-3" />}
              className="border-rose-300 dark:border-rose-500/40 text-rose-800 dark:text-rose-200 hover:bg-rose-100 dark:hover:bg-rose-500/20"
            >
              Re-Check API
            </Button>

            {isAdmin ? (
              <Button
                variant="danger"
                size="xs"
                onClick={onOpenUpdateKey}
                leftIcon={<KeyRound className="h-3 w-3" />}
              >
                Update Key
              </Button>
            ) : (
              <span className="inline-flex items-center gap-1 text-[11px] text-rose-700/80 dark:text-rose-300/80">
                <ShieldAlert className="h-3 w-3" />
                Ask an administrator to update the Gemini API key.
              </span>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss error"
          className="p-1 rounded-lg text-rose-500/70 hover:text-rose-700 dark:hover:text-rose-200 hover:bg-rose-100/80 dark:hover:bg-rose-500/20 transition-colors shrink-0"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

interface GeminiKeyModalProps {
  open: boolean;
  onClose: () => void;
  diagnostics: AiDiagnosticsResponse | null;
  isAdmin: boolean;
  onSuccess: (diag: AiDiagnosticsResponse) => void;
}

export function GeminiKeyModal({
  open,
  onClose,
  diagnostics,
  isAdmin,
  onSuccess,
}: GeminiKeyModalProps) {
  const { showToast } = useToast();
  const [apiKey, setApiKey] = useState("");
  const [model, setModel] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isRechecking, setIsRechecking] = useState(false);
  const [localDiag, setLocalDiag] = useState<AiDiagnosticsResponse | null>(null);

  const activeDiag = localDiag ?? diagnostics;

  const handleRecheck = async () => {
    setIsRechecking(true);
    try {
      const res = await api.getAiDiagnostics();
      setLocalDiag(res);
      if (res.api_working) {
        showToast(
          `Gemini API connected (${res.rest_api_connectivity?.model_used || res.configured_model || "Gemini"})`,
          "success"
        );
        onSuccess(res);
      } else {
        showToast(
          res.rest_api_connectivity?.error || "Gemini API check failed.",
          "error"
        );
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to run AI diagnostics.", "error");
    } finally {
      setIsRechecking(false);
    }
  };

  const handleSaveKey = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = apiKey.trim();
    if (trimmed.length < 15) {
      showToast("Please enter a valid Gemini API key (at least 15 characters).", "warning");
      return;
    }

    setIsSaving(true);
    try {
      const res = await api.updateGeminiKey({
        api_key: trimmed,
        model: model.trim() || undefined,
      });
      setLocalDiag(res.diagnostics);
      if (res.diagnostics?.api_working) {
        showToast("Gemini API key updated and verified!", "success");
        setApiKey("");
        onSuccess(res.diagnostics);
        onClose();
      } else {
        showToast(
          res.diagnostics?.rest_api_connectivity?.error || "Key saved, but verification failed.",
          "error"
        );
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to update Gemini API key.", "error");
    } finally {
      setIsSaving(false);
    }
  };

  const working = Boolean(activeDiag?.api_working);

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="md"
      title={
        <span className="inline-flex items-center gap-2">
          <KeyRound className="h-4.5 w-4.5 text-indigo-500" />
          <span>Gemini API Configuration</span>
        </span>
      }
      description="Inspect live connectivity or update the server's GEMINI_API_KEY."
      footer={
        <>
          <Button variant="ghost" size="sm" onClick={onClose}>
            Close
          </Button>
          <Button
            variant="outline"
            size="sm"
            loading={isRechecking}
            onClick={handleRecheck}
            leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
          >
            Re-Check API
          </Button>
          {isAdmin && (
            <Button
              variant="primary"
              size="sm"
              loading={isSaving}
              onClick={(e) => {
                void handleSaveKey(e);
              }}
              leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}
            >
              Save &amp; Test
            </Button>
          )}
        </>
      }
    >
      <div className="space-y-4">
        {/* Current Status Card */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/60 p-3.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
              Live Status
            </span>
            <Badge variant={working ? "success" : "danger"} dot>
              {working ? "Connected" : activeDiag?.error_code || "Unavailable"}
            </Badge>
          </div>
          {activeDiag?.key_masked && (
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="text-slate-500 dark:text-slate-400">Configured Key</span>
              <span className="font-mono text-slate-800 dark:text-slate-200">
                {activeDiag.key_masked}
              </span>
            </div>
          )}
          {(activeDiag?.rest_api_connectivity?.model_used || activeDiag?.configured_model) && (
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="text-slate-500 dark:text-slate-400">Model</span>
              <span className="font-mono text-slate-800 dark:text-slate-200">
                {activeDiag.rest_api_connectivity?.model_used || activeDiag.configured_model}
              </span>
            </div>
          )}
          {activeDiag?.rest_api_connectivity?.error && !working && (
            <p className="text-[11px] text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-500/10 rounded-lg px-2.5 py-2 border border-rose-200/70 dark:border-rose-500/20 break-words">
              {activeDiag.rest_api_connectivity.error}
            </p>
          )}
        </div>

        {/* Admin Update Form */}
        {isAdmin ? (
          <form onSubmit={(e) => void handleSaveKey(e)} className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                New Gemini API Key
              </label>
              <Input
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="AIzaSy..."
                autoComplete="off"
                className="font-mono text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Model Override <span className="text-slate-400 font-normal">(optional)</span>
              </label>
              <Input
                type="text"
                value={model}
                onChange={(e) => setModel(e.target.value)}
                placeholder={activeDiag?.configured_model || "gemini-2.0-flash"}
                className="font-mono text-xs"
              />
            </div>
          </form>
        ) : (
          <div className="rounded-xl border border-amber-200 dark:border-amber-500/30 bg-amber-50/70 dark:bg-amber-500/10 p-3 flex items-start gap-2.5">
            <ShieldAlert className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <p className="text-xs text-amber-800 dark:text-amber-300 leading-relaxed">
              Only administrators can update the server Gemini API key. You can still run{" "}
              <strong>Re-Check API</strong> to test current connectivity.
            </p>
          </div>
        )}
      </div>
    </Modal>
  );
}
