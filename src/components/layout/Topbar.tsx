import React, { useEffect, useRef, useState } from "react";
import {
  Activity,
  ChevronDown,
  LogOut,
  Menu,
  RefreshCw,
  Shield,
  User as UserIcon,
} from "lucide-react";
import { Badge, Button, ThemeToggle } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/cn";
import type { AppRoute } from "@/types/api";

const ROUTE_META: Record<AppRoute, { title: string; subtitle: string }> = {
  dashboard: { title: "Operations Dashboard", subtitle: "Live campus metrics & service health" },
  chat: { title: "AI Assistant", subtitle: "Grounded Gemini intelligence workspace" },
  records: { title: "Records Inspector", subtitle: "Browse synchronized multi-DB entities" },
  sync: { title: "Sync & Backups", subtitle: "Pipelines, SQL uploads & HexTorq mirror" },
  users: { title: "Users & Access", subtitle: "Team accounts & RBAC permissions" },
  diagnostics: { title: "AI Diagnostics", subtitle: "Gemini key status & backend telemetry" },
};

export interface TopbarProps {
  activeRoute: AppRoute;
  onOpenMobileMenu: () => void;
  onNavigate: (route: AppRoute) => void;
  onGlobalSync: () => void;
  isSyncing: boolean;
  aiStatus: "unknown" | "online" | "error";
  aiModelLabel?: string;
}

export function Topbar({
  activeRoute,
  onOpenMobileMenu,
  onNavigate,
  onGlobalSync,
  isSyncing,
  aiStatus,
  aiModelLabel,
}: TopbarProps) {
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  const meta = ROUTE_META[activeRoute];
  const initials = (user?.full_name || user?.username || "U")
    .split(" ")
    .map((p) => p[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <header className="h-16 shrink-0 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/85 dark:bg-[#0c121e]/85 backdrop-blur-md px-4 lg:px-6 flex items-center justify-between gap-4 z-30">
      {/* Left: Mobile Menu + Page Title */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden p-2 -ml-2 rounded-xl text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="min-w-0">
          <h1 className="text-base font-semibold text-slate-900 dark:text-slate-100 tracking-tight truncate">
            {meta.title}
          </h1>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 hidden sm:block truncate">
            {meta.subtitle}
          </p>
        </div>
      </div>

      {/* Right: AI Pill, Sync Button, Theme Toggle, User Menu */}
      <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
        <button
          type="button"
          onClick={() => onNavigate("diagnostics")}
          className="hidden md:inline-flex items-center"
          title="View AI Diagnostics"
        >
          <Badge
            variant={
              aiStatus === "online" ? "success" : aiStatus === "error" ? "danger" : "default"
            }
            dot
            size="md"
          >
            {aiStatus === "online"
              ? aiModelLabel || "Gemini Online"
              : aiStatus === "error"
              ? "AI Offline"
              : "Checking AI"}
          </Badge>
        </button>

        <Button
          variant="outline"
          size="sm"
          onClick={onGlobalSync}
          loading={isSyncing}
          leftIcon={<RefreshCw className={cn("h-3.5 w-3.5", isSyncing && "animate-spin")} />}
          title="Trigger Refresh Point Sync"
        >
          <span className="hidden sm:inline">{isSyncing ? "Syncing..." : "Sync Data"}</span>
        </Button>

        <ThemeToggle />

        {/* User Dropdown */}
        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="flex items-center gap-2 pl-1.5 pr-2 py-1 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors"
          >
            <div className="h-7 w-7 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 text-white text-xs font-semibold flex items-center justify-center shrink-0">
              {initials}
            </div>
            <div className="hidden sm:flex flex-col items-start leading-tight max-w-[120px]">
              <span className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate w-full text-left">
                {user?.full_name || user?.username}
              </span>
              <span className="text-[10px] text-slate-500 dark:text-slate-400 uppercase tracking-wide">
                {user?.role || "member"}
              </span>
            </div>
            <ChevronDown className="h-3.5 w-3.5 text-slate-400 hidden sm:block" />
          </button>

          {menuOpen && (
            <div className="absolute right-0 mt-2 w-56 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f1623] shadow-xl shadow-slate-950/15 py-1.5 z-50">
              <div className="px-3.5 py-2.5 border-b border-slate-100 dark:border-slate-800">
                <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                  {user?.full_name || user?.username}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  @{user?.username} · {user?.department || "General"}
                </p>
              </div>
              <div className="py-1 px-1.5 space-y-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onNavigate("diagnostics");
                  }}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <Activity className="h-3.5 w-3.5 text-slate-400" />
                  <span>AI Diagnostics</span>
                </button>
                {user?.role === "admin" && (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onNavigate("users");
                    }}
                    className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Shield className="h-3.5 w-3.5 text-slate-400" />
                    <span>Manage Users</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onNavigate("dashboard");
                  }}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <UserIcon className="h-3.5 w-3.5 text-slate-400" />
                  <span>Role: {(user?.role || "member").toUpperCase()}</span>
                </button>
              </div>
              <div className="border-t border-slate-100 dark:border-slate-800 mt-1 pt-1 px-1.5">
                <button
                  type="button"
                  onClick={async () => {
                    setMenuOpen(false);
                    await logout();
                  }}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
