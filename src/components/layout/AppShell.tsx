import React, { useState } from "react";
import { cn } from "@/lib/cn";
import type { AppRoute } from "@/types/api";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";

export interface AppShellProps {
  activeRoute: AppRoute;
  onSelectRoute: (route: AppRoute) => void;
  onGlobalSync: () => void;
  isSyncing: boolean;
  aiStatus: "unknown" | "online" | "error";
  aiModelLabel?: string;
  children: React.ReactNode;
  fullBleed?: boolean;
}

export function AppShell({
  activeRoute,
  onSelectRoute,
  onGlobalSync,
  isSyncing,
  aiStatus,
  aiModelLabel,
  children,
  fullBleed = false,
}: AppShellProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex h-screen w-full overflow-hidden bg-slate-50 dark:bg-[#090d16]">
      <Sidebar
        activeRoute={activeRoute}
        onSelectRoute={onSelectRoute}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((p) => !p)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Topbar
          activeRoute={activeRoute}
          onOpenMobileMenu={() => setMobileOpen(true)}
          onNavigate={onSelectRoute}
          onGlobalSync={onGlobalSync}
          isSyncing={isSyncing}
          aiStatus={aiStatus}
          aiModelLabel={aiModelLabel}
        />
        <main
          className={cn(
            "flex-1 overflow-y-auto min-h-0",
            fullBleed ? "p-0 overflow-hidden flex flex-col" : "p-4 sm:p-6"
          )}
        >
          {fullBleed ? children : <div className="max-w-[1440px] mx-auto w-full">{children}</div>}
        </main>
      </div>
    </div>
  );
}
