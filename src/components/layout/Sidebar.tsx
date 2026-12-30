import React from "react";
import {
  Activity,
  ChevronLeft,
  ChevronRight,
  Database,
  Layers,
  LayoutDashboard,
  MessageSquare,
  RefreshCw,
  Users,
  X,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/cn";
import type { AppRoute, PermissionKey } from "@/types/api";

interface NavItem {
  id: AppRoute;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  permission?: PermissionKey;
  adminOnly?: boolean;
  group: "core" | "data" | "system";
}

const NAV_ITEMS: NavItem[] = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard, permission: "dashboard", group: "core" },
  { id: "chat", label: "AI Assistant", icon: MessageSquare, permission: "chatbot", group: "core" },
  { id: "records", label: "Records Inspector", icon: Database, permission: "dashboard", group: "data" },
  { id: "sync", label: "Sync & Backups", icon: RefreshCw, permission: "upload_sql", group: "data" },
  { id: "users", label: "Users & Access", icon: Users, permission: "user_control", group: "system" },
  { id: "diagnostics", label: "AI Diagnostics", icon: Activity, group: "system" },
];

export interface SidebarProps {
  activeRoute: AppRoute;
  onSelectRoute: (route: AppRoute) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  activeRoute,
  onSelectRoute,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const { hasPermission, isAdmin } = useAuth();

  const visibleItems = NAV_ITEMS.filter((item) => {
    if (item.adminOnly && !isAdmin) return false;
    if (item.permission && !isAdmin && !hasPermission(item.permission)) {
      // Always allow diagnostics and records for admins or dashboard holders; show sync/users by permission
      return false;
    }
    return true;
  });

  const groups: Array<{ key: NavItem["group"]; label: string }> = [
    { key: "core", label: "Workspace" },
    { key: "data", label: "Data & Pipelines" },
    { key: "system", label: "Administration" },
  ];

  const renderNavContent = (isMobile = false) => (
    <div className="flex flex-col h-full">
      {/* Brand Header */}
      <div
        className={cn(
          "h-16 flex items-center border-b border-slate-200/80 dark:border-slate-800/80 shrink-0",
          collapsed && !isMobile ? "justify-center px-2" : "justify-between px-4"
        )}
      >
        <button
          type="button"
          onClick={() => {
            onSelectRoute("dashboard");
            if (isMobile) onCloseMobile();
          }}
          className="flex items-center gap-2.5 min-w-0 text-left"
        >
          <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center text-white shadow-sm shadow-indigo-500/25 shrink-0">
            <Layers className="h-5 w-5" />
          </div>
          {(!collapsed || isMobile) && (
            <div className="min-w-0">
              <div className="text-sm font-bold text-slate-900 dark:text-white tracking-tight truncate">
                Rathinam AI
              </div>
              <div className="text-[10px] font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider truncate">
                Campus Ops Hub
              </div>
            </div>
          )}
        </button>
        {isMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Close navigation menu"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 overflow-y-auto py-4 px-2.5 space-y-5">
        {groups.map((group) => {
          const items = visibleItems.filter((i) => i.group === group.key);
          if (items.length === 0) return null;
          return (
            <div key={group.key} className="space-y-1">
              {(!collapsed || isMobile) && (
                <div className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  {group.label}
                </div>
              )}
              {items.map((item) => {
                const Icon = item.icon;
                const active = activeRoute === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onSelectRoute(item.id);
                      if (isMobile) onCloseMobile();
                    }}
                    title={collapsed && !isMobile ? item.label : undefined}
                    className={cn(
                      "w-full flex items-center gap-3 rounded-xl text-sm font-medium transition-all duration-150",
                      collapsed && !isMobile ? "justify-center p-2.5" : "px-3 py-2",
                      active
                        ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300 shadow-xs"
                        : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-100"
                    )}
                  >
                    <Icon
                      className={cn(
                        "h-4.5 w-4.5 shrink-0",
                        active ? "text-indigo-600 dark:text-indigo-400" : "text-slate-400 dark:text-slate-500"
                      )}
                    />
                    {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
                  </button>
                );
              })}
            </div>
          );
        })}
      </nav>

      {/* Collapse Toggle (Desktop) */}
      {!isMobile && (
        <div className="p-2.5 border-t border-slate-200/80 dark:border-slate-800/80 shrink-0">
          <button
            type="button"
            onClick={onToggleCollapse}
            className={cn(
              "w-full flex items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-medium text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-100 transition-colors",
              collapsed && "justify-center"
            )}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <>
                <ChevronLeft className="h-4 w-4" />
                <span>Collapse sidebar</span>
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "hidden lg:flex flex-col border-r border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-[#0c121e] transition-all duration-200 shrink-0",
          collapsed ? "w-[68px]" : "w-60"
        )}
      >
        {renderNavContent(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative w-64 max-w-[82vw] bg-white dark:bg-[#0c121e] border-r border-slate-200 dark:border-slate-800 h-full shadow-2xl z-10">
            {renderNavContent(true)}
          </aside>
        </div>
      )}
    </>
  );
}
