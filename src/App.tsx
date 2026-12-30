import { useCallback, useEffect, useState } from "react";
import { AppShell } from "@/components/layout";
import { Skeleton, useToast } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { DiagnosticsView, SyncBackupsView, UsersView } from "@/features/admin";
import { LoginView } from "@/features/auth";
import { ChatView } from "@/features/chat";
import { DashboardView, RecordsInspectorView } from "@/features/dashboard";
import { api } from "@/lib/api";
import type { AppRoute } from "@/types/api";

export default function App() {
  const { isAuthenticated, isLoading, user, hasPermission, isAdmin } = useAuth();
  const { showToast } = useToast();

  const [activeRoute, setActiveRoute] = useState<AppRoute>("dashboard");
  const [isSyncing, setIsSyncing] = useState(false);
  const [aiStatus, setAiStatus] = useState<"unknown" | "online" | "error">("unknown");
  const [aiModelLabel, setAiModelLabel] = useState<string | undefined>(undefined);
  const [refreshTick, setRefreshTick] = useState(0);

  const checkAiStatus = useCallback(async () => {
    try {
      const diag = await api.getAiDiagnostics();
      const working = Boolean(
        diag.api_working || (diag.api_key_configured && diag.rest_api_connectivity?.success)
      );
      setAiStatus(working ? "online" : "error");
      setAiModelLabel(diag.rest_api_connectivity?.model_used || diag.configured_model);
    } catch {
      setAiStatus("error");
    }
  }, []);

  useEffect(() => {
    if (!isAuthenticated) return;
    checkAiStatus();
    if (!isAdmin && !hasPermission("dashboard") && hasPermission("chatbot")) {
      setActiveRoute("chat");
    }
  }, [isAuthenticated, user?.id, isAdmin, hasPermission, checkAiStatus]);

  const handleGlobalSync = useCallback(async () => {
    setIsSyncing(true);
    try {
      const res = await api.refreshSync();
      const t = res.totals || { inserted: 0, updated: 0, skipped: 0, fetched: 0 };
      showToast(
        `Sync complete: +${t.inserted} inserted, ~${t.updated} updated, =${t.skipped} skipped.`,
        "success",
        "Refresh Point Sync"
      );
      setRefreshTick((n) => n + 1);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Sync failed", "error", "Sync Error");
    } finally {
      setIsSyncing(false);
    }
  }, [showToast]);

  const handleSelectRoute = useCallback(
    (route: AppRoute) => {
      if (route === "users" && !isAdmin && !hasPermission("user_control")) {
        showToast("Access denied: User Control permission required.", "error");
        return;
      }
      if (route === "dashboard" && !isAdmin && !hasPermission("dashboard")) {
        showToast("Access denied: Dashboard permission required.", "error");
        return;
      }
      if (route === "chat" && !isAdmin && !hasPermission("chatbot")) {
        showToast("Access denied: Chatbot permission required.", "error");
        return;
      }
      if (route === "sync" && !isAdmin && !hasPermission("upload_sql")) {
        showToast("Access denied: Sync & SQL Upload permission required.", "error");
        return;
      }
      setActiveRoute(route);
    },
    [isAdmin, hasPermission, showToast]
  );

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#090d16] p-6">
        <div className="w-full max-w-sm space-y-4">
          <Skeleton className="h-12 w-12 rounded-2xl mx-auto" />
          <Skeleton className="h-4 w-40 mx-auto" />
          <Skeleton className="h-3 w-56 mx-auto" />
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <LoginView
        onSuccess={() => {
          checkAiStatus();
          setActiveRoute("dashboard");
        }}
      />
    );
  }

  const renderActiveView = () => {
    switch (activeRoute) {
      case "dashboard":
        return <DashboardView key={`dashboard-${refreshTick}`} />;
      case "chat":
        return <ChatView key={`chat-${user?.id || "anon"}`} />;
      case "records":
        return <RecordsInspectorView key={`records-${refreshTick}`} />;
      case "sync":
        return <SyncBackupsView key={`sync-${refreshTick}`} />;
      case "users":
        return <UsersView />;
      case "diagnostics":
        return <DiagnosticsView />;
      default:
        return <DashboardView key={`dashboard-${refreshTick}`} />;
    }
  };

  return (
    <AppShell
      activeRoute={activeRoute}
      onSelectRoute={handleSelectRoute}
      onGlobalSync={handleGlobalSync}
      isSyncing={isSyncing}
      aiStatus={aiStatus}
      aiModelLabel={aiModelLabel}
      fullBleed={activeRoute === "chat"}
    >
      {renderActiveView()}
    </AppShell>
  );
}
