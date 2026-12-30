import { useMemo, useState } from "react";
import {
  FileText,
  MessageSquarePlus,
  MessageSquareText,
  PanelLeftClose,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { Button, Skeleton } from "@/components/ui";
import { cn } from "@/lib/cn";
import type { ChatSession } from "@/types/api";
import { formatRelativeTime } from "./constants";

interface SessionSidebarProps {
  sessions: ChatSession[];
  activeSessionId: string | null;
  isLoading: boolean;
  desktopOpen: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onCollapseDesktop: () => void;
  onSelectSession: (sessionId: string) => void;
  onNewChat: () => void;
  onDeleteSession: (sessionId: string) => Promise<void>;
  onOpenReport: (sessionId: string) => void;
}

export function SessionSidebar({
  sessions,
  activeSessionId,
  isLoading,
  desktopOpen,
  mobileOpen,
  onCloseMobile,
  onCollapseDesktop,
  onSelectSession,
  onNewChat,
  onDeleteSession,
  onOpenReport,
}: SessionSidebarProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const filteredSessions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return sessions;
    return sessions.filter((s) => (s.title || "Untitled Chat").toLowerCase().includes(q));
  }, [sessions, searchQuery]);

  const handleConfirmDelete = async (sessionId: string) => {
    setDeletingId(sessionId);
    try {
      await onDeleteSession(sessionId);
    } finally {
      setDeletingId(null);
      setConfirmDeleteId(null);
    }
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white dark:bg-[#0d1320] border-r border-slate-200 dark:border-slate-800/90">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 px-3.5 py-3 border-b border-slate-100 dark:border-slate-800/80 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <MessageSquareText className="h-4 w-4 text-indigo-500 shrink-0" />
          <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
            Chat History
          </span>
          <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
            {sessions.length}
          </span>
        </div>

        <button
          type="button"
          onClick={onCollapseDesktop}
          title="Collapse sidebar"
          className="hidden lg:inline-flex p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        >
          <PanelLeftClose className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          title="Close sidebar"
          className="lg:hidden inline-flex p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* New Chat & Search */}
      <div className="p-3 space-y-2.5 shrink-0 border-b border-slate-100 dark:border-slate-800/60">
        <Button
          variant="primary"
          size="sm"
          className="w-full justify-center"
          leftIcon={<MessageSquarePlus className="h-3.5 w-3.5" />}
          onClick={() => {
            onNewChat();
            onCloseMobile();
          }}
        >
          New Chat
        </Button>

        <div className="relative">
          <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search conversations…"
            className={cn(
              "w-full h-8 pl-8 pr-7 rounded-lg text-xs border border-slate-200 dark:border-slate-700/80",
              "bg-slate-50 dark:bg-slate-900/70 text-slate-800 dark:text-slate-200",
              "placeholder:text-slate-400 dark:placeholder:text-slate-500",
              "focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
            )}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              aria-label="Clear search"
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </div>
      </div>

      {/* Sessions List */}
      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {isLoading ? (
          <div className="space-y-2 p-1.5">
            <Skeleton className="h-14 w-full rounded-xl" />
            <Skeleton className="h-14 w-full rounded-xl" />
            <Skeleton className="h-14 w-full rounded-xl" />
          </div>
        ) : filteredSessions.length === 0 ? (
          <div className="px-3 py-8 text-center">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {searchQuery ? "No matching chats" : "No conversations yet"}
            </p>
            <p className="mt-1 text-[11px] text-slate-400 dark:text-slate-500">
              {searchQuery
                ? "Try a different keyword."
                : "Start asking questions to save history automatically."}
            </p>
          </div>
        ) : (
          filteredSessions.map((session) => {
            const isActive = session.id === activeSessionId;
            const isConfirming = confirmDeleteId === session.id;
            const isDeleting = deletingId === session.id;

            return (
              <div
                key={session.id}
                onClick={() => {
                  if (isConfirming) return;
                  onSelectSession(session.id);
                  onCloseMobile();
                }}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    if (isConfirming) return;
                    e.preventDefault();
                    onSelectSession(session.id);
                    onCloseMobile();
                  }
                }}
                className={cn(
                  "group relative rounded-xl px-3 py-2.5 transition-all duration-150 border cursor-pointer",
                  isActive
                    ? "bg-indigo-50/90 dark:bg-indigo-500/15 border-indigo-200/80 dark:border-indigo-500/30"
                    : "bg-transparent border-transparent hover:bg-slate-50 dark:hover:bg-slate-800/60"
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p
                      className={cn(
                        "text-xs font-medium truncate",
                        isActive
                          ? "text-indigo-900 dark:text-indigo-200"
                          : "text-slate-800 dark:text-slate-200"
                      )}
                      title={session.title}
                    >
                      {session.title || "Untitled Chat"}
                    </p>
                    <div className="flex items-center gap-1.5 mt-1 text-[10px] text-slate-400 dark:text-slate-500">
                      <span>{formatRelativeTime(session.updated_at || session.created_at)}</span>
                      {typeof session.message_count === "number" && (
                        <>
                          <span>•</span>
                          <span>
                            {session.message_count} {session.message_count === 1 ? "msg" : "msgs"}
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Quick Actions */}
                  {!isConfirming && (
                    <div
                      className={cn(
                        "flex items-center gap-0.5 shrink-0 transition-opacity",
                        isActive ? "opacity-100" : "opacity-0 group-hover:opacity-100 focus-within:opacity-100"
                      )}
                    >
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenReport(session.id);
                        }}
                        title="View / Export report"
                        className="p-1 rounded-md text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-white dark:hover:bg-slate-700/70 transition-colors"
                      >
                        <FileText className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setConfirmDeleteId(session.id);
                        }}
                        title="Delete conversation"
                        className="p-1 rounded-md text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-white dark:hover:bg-slate-700/70 transition-colors"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Inline Delete Confirmation */}
                {isConfirming && (
                  <div
                    className="mt-2 pt-2 border-t border-rose-200/70 dark:border-rose-500/20 flex items-center justify-between gap-2"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <span className="text-[11px] font-medium text-rose-600 dark:text-rose-400">
                      Delete chat?
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-2 py-0.5 rounded-md text-[10px] font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={isDeleting}
                        onClick={() => void handleConfirmDelete(session.id)}
                        className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-rose-600 text-white hover:bg-rose-700 disabled:opacity-50"
                      >
                        {isDeleting ? "Deleting…" : "Delete"}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Collapsible Panel */}
      <aside
        className={cn(
          "hidden lg:block h-full shrink-0 transition-all duration-200 overflow-hidden",
          desktopOpen ? "w-72" : "w-0"
        )}
        aria-hidden={!desktopOpen}
      >
        <div className="w-72 h-full">{sidebarContent}</div>
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-40 flex">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] h-full shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
