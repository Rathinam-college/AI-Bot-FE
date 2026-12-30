import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  FileText,
  KeyRound,
  PanelLeftOpen,
  RotateCcw,
  SendHorizontal,
  Sparkles,
} from "lucide-react";
import { Badge, Button, Skeleton, useToast } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { ApiError, api } from "@/lib/api";
import { cn } from "@/lib/cn";
import type {
  AiDiagnosticsResponse,
  ChatMessage,
  ChatSession,
  ChatSessionReportResponse,
} from "@/types/api";
import { ApiErrorBanner, type ChatApiErrorInfo, GeminiKeyModal } from "./ApiErrorBanner";
import { QUICK_CHIP_PROMPTS } from "./constants";
import { EmptyStatePrompts } from "./EmptyStatePrompts";
import { MessageBubble, TypingIndicator } from "./MessageBubble";
import { SessionReportModal } from "./SessionReportModal";
import { SessionSidebar } from "./SessionSidebar";

export function ChatView() {
  const { user, isAdmin } = useAuth();
  const { showToast } = useToast();

  // Sessions & messages
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [activeSessionTitle, setActiveSessionTitle] = useState<string>("New Chat");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);

  // Composer & sending
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);

  // Sidebar state (desktop default open, mobile default closed)
  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState(true);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // AI Diagnostics & error banner
  const [diagnostics, setDiagnostics] = useState<AiDiagnosticsResponse | null>(null);
  const [apiError, setApiError] = useState<ChatApiErrorInfo | null>(null);
  const [isCheckingApi, setIsCheckingApi] = useState(false);
  const [keyModalOpen, setKeyModalOpen] = useState(false);

  // Report modal
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [reportLoading, setReportLoading] = useState(false);
  const [reportData, setReportData] = useState<ChatSessionReportResponse | null>(null);

  // Scroll helpers
  const messagesScrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [showScrollBottom, setShowScrollBottom] = useState(false);

  const scrollToBottom = useCallback((behavior: ScrollBehavior = "smooth") => {
    const el = messagesScrollRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior });
  }, []);

  const handleScroll = useCallback(() => {
    const el = messagesScrollRef.current;
    if (!el) return;
    const distFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    setShowScrollBottom(distFromBottom > 140);
  }, []);

  // Auto-resize composer textarea
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [input]);

  // Load sessions from backend
  const loadSessions = useCallback(async () => {
    try {
      const res = await api.getChatSessions();
      setSessions(res.sessions ?? []);
    } catch (err) {
      console.warn("Failed to load chat sessions:", err);
    } finally {
      setLoadingSessions(false);
    }
  }, []);

  // Check Gemini AI health silently on mount
  const checkAiHealth = useCallback(
    async (notifyOnOk = false) => {
      setIsCheckingApi(true);
      try {
        const diag = await api.getAiDiagnostics();
        setDiagnostics(diag);
        const working = Boolean(
          diag.api_working ||
            (diag.api_key_configured && diag.rest_api_connectivity?.success)
        );
        if (!working) {
          const code =
            diag.error_code ||
            (diag.api_key_configured ? "GEMINI_API_KEY_INVALID" : "GEMINI_API_KEY_MISSING");
          const title =
            code === "GEMINI_API_KEY_MISSING"
              ? "Gemini API Key Missing"
              : code === "GEMINI_QUOTA_EXCEEDED"
              ? "Gemini API Quota Exceeded"
              : "Gemini API Key Invalid or Unavailable";
          setApiError({
            title,
            message:
              diag.rest_api_connectivity?.error ||
              "Gemini API is not responding. Check your key or try re-checking.",
            errorCode: code,
          });
        } else {
          setApiError(null);
          if (notifyOnOk) {
            showToast(
              `Gemini API connected (${diag.rest_api_connectivity?.model_used || diag.configured_model || "Gemini"})`,
              "success"
            );
          }
        }
      } catch (err) {
        if (notifyOnOk) {
          showToast(
            err instanceof Error ? err.message : "Could not reach AI diagnostics.",
            "error"
          );
        }
      } finally {
        setIsCheckingApi(false);
      }
    },
    [showToast]
  );

  useEffect(() => {
    void loadSessions();
    void checkAiHealth(false);
  }, [loadSessions, checkAiHealth]);

  // Select a session and load its messages
  const handleSelectSession = useCallback(
    async (sessionId: string) => {
      if (sessionId === activeSessionId && messages.length > 0) return;
      setActiveSessionId(sessionId);
      setLoadingMessages(true);
      setApiError(null);
      try {
        const res = await api.getSessionMessages(sessionId);
        setActiveSessionTitle(res.session?.title || "Campus Intelligence Session");
        setMessages(res.messages ?? []);
        window.setTimeout(() => scrollToBottom("auto"), 40);
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : "Could not load chat messages.",
          "error"
        );
      } finally {
        setLoadingMessages(false);
      }
    },
    [activeSessionId, messages.length, scrollToBottom, showToast]
  );

  // Start a fresh draft chat
  const handleNewChat = useCallback(() => {
    setActiveSessionId(null);
    setActiveSessionTitle("New Chat");
    setMessages([]);
    setInput("");
    setApiError(null);
    window.setTimeout(() => textareaRef.current?.focus(), 40);
  }, []);

  // Delete a session
  const handleDeleteSession = useCallback(
    async (sessionId: string) => {
      try {
        await api.deleteChatSession(sessionId);
        setSessions((prev) => prev.filter((s) => s.id !== sessionId));
        if (activeSessionId === sessionId) {
          handleNewChat();
        }
        showToast("Conversation deleted.", "info");
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : "Failed to delete conversation.",
          "error"
        );
      }
    },
    [activeSessionId, handleNewChat, showToast]
  );

  // Generate/view session report
  const handleOpenReport = useCallback(
    async (targetSessionId?: string) => {
      const sid = targetSessionId ?? activeSessionId;
      if (!sid && messages.length === 0) {
        showToast("Ask a question first to generate a session report.", "warning");
        return;
      }

      setReportModalOpen(true);
      setReportLoading(true);
      setReportData(null);

      try {
        if (sid) {
          const data = await api.getSessionReport(sid);
          setReportData(data);
        } else {
          const userQueries = messages.filter((m) => m.role === "user");
          const assistantReplies = messages.filter((m) => m.role === "assistant");
          const groundedSum = messages.reduce((sum, m) => sum + (m.grounded_count ?? 0), 0);
          setReportData({
            status: "success",
            session: {
              id: "unsaved_session",
              title: activeSessionTitle || "Campus Intelligence Session",
            },
            metadata: {
              session_id: "unsaved_session",
              title: activeSessionTitle || "Campus Intelligence Session",
              generated_at: new Date().toLocaleString(),
              generated_by: user?.full_name || "Campus Staff",
              role: user?.role || "member",
              total_turns: messages.length,
              user_queries_count: userQueries.length,
              assistant_responses_count: assistantReplies.length,
              topics: ["Campus Operations Intelligence"],
              grounded_records_examined: groundedSum,
            },
            messages,
          });
        }
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : "Failed to generate report.",
          "error"
        );
        setReportModalOpen(false);
      } finally {
        setReportLoading(false);
      }
    },
    [activeSessionId, activeSessionTitle, messages, showToast, user?.full_name, user?.role]
  );

  // Send message to /api/chat
  const handleSendMessage = useCallback(
    async (rawText?: string) => {
      const text = (rawText ?? input).trim();
      if (!text || isSending) return;

      const userTurn: ChatMessage = {
        id: `local-user-${Date.now()}`,
        role: "user",
        content: text,
        created_at: new Date().toISOString(),
      };

      const priorHistory = messages.slice(-8).map((m) => ({
        role: m.role,
        content: m.content,
      }));

      setInput("");
      setIsSending(true);
      setApiError(null);
      setMessages((prev) => [...prev, userTurn]);
      window.setTimeout(() => scrollToBottom("smooth"), 30);

      try {
        const res = await api.sendChat({
          message: text,
          history: priorHistory,
          session_id: activeSessionId,
        });

        const nextSessionId = res.session_id || activeSessionId;
        if (nextSessionId && nextSessionId !== activeSessionId) {
          setActiveSessionId(nextSessionId);
        }
        if (activeSessionTitle === "New Chat") {
          setActiveSessionTitle(text.length > 42 ? `${text.slice(0, 42)}…` : text);
        }

        const assistantTurn: ChatMessage = {
          id: `local-asst-${Date.now()}`,
          session_id: nextSessionId ?? undefined,
          role: "assistant",
          content: res.answer,
          model: res.model,
          grounded_count: res.grounded_records_count,
          created_at: new Date().toISOString(),
        };

        setMessages((prev) => [...prev, assistantTurn]);
        window.setTimeout(() => scrollToBottom("smooth"), 50);
        void loadSessions();
      } catch (err) {
        if (err instanceof ApiError) {
          const code = err.errorCode || `HTTP_${err.status}`;
          const title = err.title || "Gemini API Error";
          setApiError({
            title,
            message: err.message,
            errorCode: code,
          });
          setMessages((prev) => [
            ...prev,
            {
              id: `local-err-${Date.now()}`,
              role: "assistant",
              content: `**${title}** (\`${code}\`): ${err.message}`,
              created_at: new Date().toISOString(),
            },
          ]);
          showToast(`${title}: ${err.message}`, "error");
        } else {
          const msg = err instanceof Error ? err.message : "Failed to reach AI backend.";
          setApiError({
            title: "Connection Error",
            message: msg,
            errorCode: "NETWORK_ERROR",
          });
          showToast(msg, "error");
        }
      } finally {
        setIsSending(false);
        window.setTimeout(() => textareaRef.current?.focus(), 40);
      }
    },
    [activeSessionId, activeSessionTitle, input, isSending, loadSessions, messages, scrollToBottom, showToast]
  );

  const handleComposerKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void handleSendMessage();
    }
  };

  const aiWorking = diagnostics
    ? Boolean(
        diagnostics.api_working ||
          (diagnostics.api_key_configured && diagnostics.rest_api_connectivity?.success)
      )
    : null;

  return (
    <div className="flex h-[calc(100vh-4rem)] min-h-[520px] w-full overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800/90 bg-slate-50/60 dark:bg-[#090d16] shadow-sm">
      {/* Collapsible Session History Sidebar */}
      <SessionSidebar
        sessions={sessions}
        activeSessionId={activeSessionId}
        isLoading={loadingSessions}
        desktopOpen={desktopSidebarOpen}
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
        onCollapseDesktop={() => setDesktopSidebarOpen(false)}
        onSelectSession={(sid) => void handleSelectSession(sid)}
        onNewChat={handleNewChat}
        onDeleteSession={handleDeleteSession}
        onOpenReport={(sid) => void handleOpenReport(sid)}
      />

      {/* Main Chat Pane */}
      <div className="flex flex-col flex-1 min-w-0 h-full bg-slate-50/40 dark:bg-[#090d16]">
        {/* Chat Header Toolbar */}
        <div className="flex items-center justify-between gap-3 px-3 sm:px-5 py-2.5 border-b border-slate-200 dark:border-slate-800/90 bg-white/90 dark:bg-[#0d1320]/90 backdrop-blur-md shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            {/* Sidebar Open Buttons */}
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              title="Open chat history"
              className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
            >
              <PanelLeftOpen className="h-4.5 w-4.5" />
            </button>
            {!desktopSidebarOpen && (
              <button
                type="button"
                onClick={() => setDesktopSidebarOpen(true)}
                title="Expand chat history"
                className="hidden lg:inline-flex p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
              >
                <PanelLeftOpen className="h-4.5 w-4.5" />
              </button>
            )}

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                  {activeSessionTitle}
                </h1>
                <Badge
                  variant={aiWorking === false ? "danger" : aiWorking === true ? "success" : "default"}
                  dot
                  size="sm"
                  className="hidden sm:inline-flex cursor-pointer"
                  onClick={() => setKeyModalOpen(true)}
                  title="Click to inspect Gemini API diagnostics"
                >
                  {aiWorking === false
                    ? "AI Issue"
                    : aiWorking === true
                    ? diagnostics?.rest_api_connectivity?.model_used || "Gemini Live"
                    : "Checking AI…"}
                </Badge>
              </div>
            </div>
          </div>

          {/* Right Toolbar Actions */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <Button
              variant="ghost"
              size="xs"
              onClick={() => setKeyModalOpen(true)}
              title="Gemini API diagnostics & key"
              leftIcon={<KeyRound className="h-3.5 w-3.5" />}
              className="hidden md:inline-flex"
            >
              API Key
            </Button>
            <Button
              variant="outline"
              size="xs"
              disabled={messages.length === 0 && !activeSessionId}
              onClick={() => void handleOpenReport()}
              leftIcon={<FileText className="h-3.5 w-3.5" />}
            >
              <span className="hidden sm:inline">Report</span>
            </Button>
            <Button
              variant="secondary"
              size="xs"
              onClick={handleNewChat}
              leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
            >
              <span className="hidden sm:inline">New Chat</span>
            </Button>
          </div>
        </div>

        {/* Actionable Gemini / API Error Banner */}
        {apiError && (
          <ApiErrorBanner
            error={apiError}
            isAdmin={isAdmin}
            isChecking={isCheckingApi}
            onRecheck={() => void checkAiHealth(true)}
            onOpenUpdateKey={() => setKeyModalOpen(true)}
            onDismiss={() => setApiError(null)}
          />
        )}

        {/* Messages Viewport */}
        <div className="relative flex-1 min-h-0">
          <div
            ref={messagesScrollRef}
            onScroll={handleScroll}
            className="h-full overflow-y-auto px-3 sm:px-6 py-4 sm:py-6"
          >
            {loadingMessages ? (
              <div className="max-w-3xl mx-auto space-y-5 py-4">
                <div className="flex justify-end">
                  <Skeleton className="h-12 w-64 rounded-2xl" />
                </div>
                <div className="flex items-start gap-3">
                  <Skeleton className="h-8 w-8 rounded-xl shrink-0" />
                  <Skeleton className="h-28 w-full max-w-xl rounded-2xl" />
                </div>
              </div>
            ) : messages.length === 0 ? (
              <EmptyStatePrompts
                disabled={isSending}
                onSelectPrompt={(prompt) => void handleSendMessage(prompt)}
              />
            ) : (
              <div className="max-w-3xl mx-auto space-y-5 pb-4">
                {messages.map((msg, idx) => (
                  <MessageBubble
                    key={msg.id ?? `${msg.role}-${idx}`}
                    message={msg}
                    userName={user?.full_name || user?.username || "You"}
                  />
                ))}
                {isSending && <TypingIndicator />}
              </div>
            )}
          </div>

          {/* Scroll to Bottom Button */}
          {showScrollBottom && messages.length > 0 && (
            <button
              type="button"
              onClick={() => scrollToBottom("smooth")}
              aria-label="Scroll to latest message"
              className="absolute bottom-3 right-4 sm:right-6 h-8 w-8 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-md flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
            >
              <ArrowDown className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Bottom Composer Area */}
        <div className="border-t border-slate-200 dark:border-slate-800/90 bg-white/95 dark:bg-[#0d1320]/95 backdrop-blur-md px-3 sm:px-6 pt-2.5 pb-3 shrink-0">
          <div className="max-w-3xl mx-auto space-y-2">
            {/* Quick Chips Row (visible when chatting) */}
            {messages.length > 0 && (
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
                <Sparkles className="h-3 w-3 text-indigo-500 shrink-0 mr-0.5" />
                {QUICK_CHIP_PROMPTS.map((chip) => (
                  <button
                    key={chip.label}
                    type="button"
                    disabled={isSending}
                    onClick={() => void handleSendMessage(chip.prompt)}
                    className={cn(
                      "px-2.5 py-1 rounded-full text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors",
                      "border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-800/60",
                      "text-slate-600 dark:text-slate-300 hover:border-indigo-300 dark:hover:border-indigo-500/40",
                      "hover:text-indigo-600 dark:hover:text-indigo-300 disabled:opacity-50"
                    )}
                  >
                    {chip.label}
                  </button>
                ))}
              </div>
            )}

            {/* Input Form */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleSendMessage();
              }}
              className={cn(
                "flex items-end gap-2 rounded-2xl border border-slate-200 dark:border-slate-700/80",
                "bg-slate-50/70 dark:bg-slate-900/70 p-2 pl-3.5 transition-all",
                "focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/20 focus-within:bg-white dark:focus-within:bg-slate-900"
              )}
            >
              <textarea
                ref={textareaRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleComposerKeyDown}
                rows={1}
                disabled={isSending}
                placeholder="Ask about campus CCTV, Food inventory, Transport fleet, or tickets…"
                className="flex-1 resize-none bg-transparent text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none py-1.5 max-h-40 leading-relaxed"
              />
              <Button
                type="submit"
                variant="primary"
                size="sm"
                loading={isSending}
                disabled={!input.trim() || isSending}
                className="rounded-xl h-9 px-3.5 shrink-0"
                rightIcon={<SendHorizontal className="h-3.5 w-3.5" />}
              >
                <span className="hidden sm:inline">Send</span>
              </Button>
            </form>

            <p className="text-[10px] text-center text-slate-400 dark:text-slate-500">
              Grounded in live campus PostgreSQL records • <kbd className="font-mono">Enter</kbd> to send,{" "}
              <kbd className="font-mono">Shift+Enter</kbd> for newline
            </p>
          </div>
        </div>
      </div>

      {/* Session Report Modal */}
      <SessionReportModal
        open={reportModalOpen}
        onClose={() => setReportModalOpen(false)}
        isLoading={reportLoading}
        report={reportData}
      />

      {/* Gemini Key Quick Modal */}
      <GeminiKeyModal
        open={keyModalOpen}
        onClose={() => setKeyModalOpen(false)}
        diagnostics={diagnostics}
        isAdmin={isAdmin}
        onSuccess={(diag) => {
          setDiagnostics(diag);
          if (diag.api_working) {
            setApiError(null);
          }
        }}
      />
    </div>
  );
}
