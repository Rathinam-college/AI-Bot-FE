import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertCircle,
  Bus,
  Camera,
  CheckCircle2,
  Clock,
  Database,
  Fuel,
  HardDrive,
  Network,
  Package,
  RefreshCw,
  ShieldCheck,
  ShoppingCart,
  Store,
  Ticket,
  Utensils,
  Fingerprint,
  FileCheck2,
  Users,
  MessageSquare,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  Skeleton,
  Tabs,
} from "@/components/ui";
import { useTheme } from "@/context/ThemeContext";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";
import type {
  DashboardSummaryResponse,
  MetricsSummaryResponse,
  MonthlyAuditReportResponse,
  SyncHistoryItem,
} from "@/types/api";
import {
  formatCompactCurrency,
  formatDateTime,
  formatNumber,
  formatRelativeTime,
} from "./formatters";

type DeptTab = "overview" | "cctv" | "food" | "transport";

const DEPT_COLORS: Record<string, string> = {
  CCTV: "#06b6d4",
  Food: "#10b981",
  Transport: "#f59e0b",
};

interface KpiCardProps {
  label: string;
  value: string | number;
  subtext?: string;
  icon: React.ReactNode;
  accentClass: string;
  badgeText?: string;
  badgeVariant?: "default" | "success" | "warning" | "danger" | "info" | "purple";
}

function KpiCard({
  label,
  value,
  subtext,
  icon,
  accentClass,
  badgeText,
  badgeVariant = "default",
}: KpiCardProps) {
  return (
    <Card className="relative overflow-hidden transition-all duration-150 hover:shadow-md hover:border-slate-300 dark:hover:border-slate-700">
      <CardContent className="p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
              {label}
            </p>
            <p className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 dark:text-white font-mono">
              {value}
            </p>
            {subtext && (
              <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {subtext}
              </p>
            )}
          </div>
          <div
            className={cn(
              "h-10 w-10 rounded-xl flex items-center justify-center shrink-0",
              accentClass
            )}
          >
            {icon}
          </div>
        </div>
        {badgeText && (
          <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800/70">
            <Badge variant={badgeVariant} className="text-[10px]">
              {badgeText}
            </Badge>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    name?: string;
    value?: number | string;
    payload?: { name?: string; fill?: string; color?: string; unit?: string };
  }>;
  label?: string;
  isDark: boolean;
}

function ChartTooltip({ active, payload, label, isDark }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0];
  const title = label || item.name || item.payload?.name || "";
  const unit = item.payload?.unit ? ` ${item.payload.unit}` : "";
  return (
    <div
      className={cn(
        "rounded-xl border px-3 py-2 shadow-lg text-xs",
        isDark
          ? "bg-slate-900/95 border-slate-700 text-slate-100"
          : "bg-white/95 border-slate-200 text-slate-900"
      )}
    >
      {title && <p className="font-semibold mb-1">{title}</p>}
      <p className="font-mono">
        {formatNumber(item.value)}
        {unit}
      </p>
    </div>
  );
}

export function DashboardView() {
  const { isDark } = useTheme();
  const [activeTab, setActiveTab] = useState<DeptTab>("overview");
  const [summary, setSummary] = useState<DashboardSummaryResponse | null>(null);
  const [metrics, setMetrics] = useState<MetricsSummaryResponse | null>(null);
  const [history, setHistory] = useState<SyncHistoryItem[]>([]);
  const [auditSpend, setAuditSpend] = useState<{
    month?: string;
    foodSpend?: number;
    totalSpend?: number;
    fuelSpend?: number;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);

    try {
      const [sumRes, metRes, histRes] = await Promise.all([
        api.getDashboardSummary(),
        api.getMetrics(),
        api.getHistory(8),
      ]);
      setSummary(sumRes);
      setMetrics(metRes);
      setHistory(histRes.history ?? []);

      // Non-blocking fetch for latest monthly spending KPI
      api
        .getMonthlyAudit()
        .then((audit: MonthlyAuditReportResponse) => {
          const exec = audit.executive_summary as Record<string, unknown> | undefined;
          const period = audit.audit_period as Record<string, unknown> | undefined;
          const deptSpend = exec?.department_spending as Record<string, unknown> | undefined;
          if (exec) {
            setAuditSpend({
              month: typeof period?.month_label === "string" ? period.month_label : undefined,
              totalSpend: Number(exec.total_campus_spend ?? 0),
              foodSpend: Number(deptSpend?.Food ?? 0),
              fuelSpend: Number(deptSpend?.Transport ?? 0),
            });
          }
        })
        .catch(() => {
          // optional enrichment
        });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load dashboard summary.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadData(false);
  }, [loadData]);

  const axisColor = isDark ? "#94a3b8" : "#64748b";
  const gridColor = isDark ? "rgba(148,163,184,0.12)" : "rgba(15,23,42,0.08)";

  const departmentDistData = useMemo(() => {
    const depts = summary?.system?.departments ?? metrics?.app_breakdown ?? {};
    return Object.entries(depts).map(([name, value]) => ({
      name,
      value: Number(value) || 0,
      fill: DEPT_COLORS[name] ?? "#6366f1",
      unit: "records",
    }));
  }, [summary, metrics]);

  const cctvChartData = useMemo(() => {
    const chart = summary?.cctv?.chart;
    if (!chart) return [];
    return chart.labels.map((label, idx) => ({
      name: label,
      value: chart.values[idx] ?? 0,
      fill: chart.colors[idx] ?? "#06b6d4",
      unit: chart.unit,
    }));
  }, [summary]);

  const cctvTicketDonutData = useMemo(() => {
    if (!summary?.cctv) return [];
    return [
      {
        name: "Open Tickets",
        value: summary.cctv.open_tickets,
        fill: "#f43f5e",
        unit: "tickets",
      },
      {
        name: "Resolved Tickets",
        value: summary.cctv.resolved_tickets,
        fill: "#10b981",
        unit: "tickets",
      },
    ];
  }, [summary]);

  const foodChartData = useMemo(() => {
    const chart = summary?.food?.chart;
    if (!chart) return [];
    return chart.labels.map((label, idx) => ({
      name: label,
      value: chart.values[idx] ?? 0,
      fill: chart.colors[idx] ?? "#10b981",
      unit: chart.unit,
    }));
  }, [summary]);

  const transportChartData = useMemo(() => {
    const chart = summary?.transport?.chart;
    if (!chart) return [];
    return chart.labels.map((label, idx) => ({
      name: label,
      value: chart.values[idx] ?? 0,
      fill: chart.colors[idx] ?? "#f59e0b",
      unit: chart.unit,
    }));
  }, [summary]);

  const latestSyncAt = useMemo(() => {
    const ls = metrics?.latest_sync as Record<string, unknown> | undefined;
    if (typeof ls?.synced_at === "string") return ls.synced_at;
    if (summary?.system?.last_synced_at) return summary.system.last_synced_at;
    if (history[0]?.synced_at) return history[0].synced_at;
    return null;
  }, [metrics, summary, history]);

  const tabs = [
    {
      id: "overview" as DeptTab,
      label: "Overview",
      icon: <Activity className="h-3.5 w-3.5" />,
      badge: summary ? formatNumber(summary.system.total_records) : undefined,
    },
    {
      id: "cctv" as DeptTab,
      label: "CCTV",
      icon: <Camera className="h-3.5 w-3.5" />,
      badge: summary ? formatNumber(summary.cctv.total_records) : undefined,
    },
    {
      id: "food" as DeptTab,
      label: "Food",
      icon: <Utensils className="h-3.5 w-3.5" />,
      badge: summary ? formatNumber(summary.food.total_records) : undefined,
    },
    {
      id: "transport" as DeptTab,
      label: "Transport",
      icon: <Bus className="h-3.5 w-3.5" />,
      badge: summary ? formatNumber(summary.transport.total_records) : undefined,
    },
  ];

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-2">
            <Skeleton className="h-7 w-64" />
            <Skeleton className="h-4 w-96 max-w-full" />
          </div>
          <Skeleton className="h-9 w-28" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-32 rounded-2xl" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <Skeleton className="h-80 rounded-2xl lg:col-span-2" />
          <Skeleton className="h-80 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (error || !summary) {
    return (
      <EmptyState
        icon={<AlertCircle className="h-6 w-6 text-rose-500" />}
        title="Unable to load dashboard"
        description={error || "No data returned from the backend summary endpoint."}
        action={
          <Button onClick={() => void loadData(true)} leftIcon={<RefreshCw className="h-4 w-4" />}>
            Retry
          </Button>
        }
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Campus Operations Dashboard
            </h1>
            <Badge variant="success" dot>
              Live Telemetry
            </Badge>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-2 flex-wrap">
            <span>
              {formatNumber(summary.system.departments_count)} active departments
            </span>
            <span>•</span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              Last synced {formatRelativeTime(latestSyncAt)}
            </span>
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <Tabs items={tabs} value={activeTab} onChange={setActiveTab} />
          <Button
            variant="secondary"
            size="sm"
            loading={refreshing}
            leftIcon={<RefreshCw className={cn("h-3.5 w-3.5", refreshing && "animate-spin")} />}
            onClick={() => void loadData(true)}
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* OVERVIEW TAB */}
      {activeTab === "overview" && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <KpiCard
              label="Total Campus Records"
              value={formatNumber(summary.system.total_records)}
              subtext={`${formatNumber(summary.system.users_count)} users • ${formatNumber(summary.system.sessions_count)} AI sessions`}
              icon={<Database className="h-5 w-5" />}
              accentClass="bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400"
              badgeText={`${summary.system.departments_count} Integrated Departments`}
              badgeVariant="info"
            />
            <KpiCard
              label="CCTV & Security Assets"
              value={formatNumber(summary.cctv.total_records)}
              subtext={`${formatNumber(summary.cctv.cameras)} Cameras • ${formatNumber(summary.cctv.nvrs)} NVRs • ${formatNumber(summary.cctv.biometrics)} Bio • ${formatNumber(summary.cctv.switches)} SW`}
              icon={<ShieldCheck className="h-5 w-5" />}
              accentClass="bg-cyan-50 text-cyan-600 dark:bg-cyan-500/15 dark:text-cyan-400"
              badgeText={`${formatNumber(summary.cctv.open_tickets)} Open / ${formatNumber(summary.cctv.tickets)} Tickets`}
              badgeVariant={summary.cctv.open_tickets > 0 ? "warning" : "success"}
            />
            <KpiCard
              label="Food & Catering"
              value={formatNumber(summary.food.total_records)}
              subtext={
                auditSpend?.foodSpend
                  ? `${auditSpend.month ?? "Latest"} spend: ${formatCompactCurrency(auditSpend.foodSpend)}`
                  : `${formatNumber(summary.food.purchase_requests)} PRs • ${formatNumber(summary.food.vendors)} Vendors`
              }
              icon={<Utensils className="h-5 w-5" />}
              accentClass="bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400"
              badgeText={summary.food.status}
              badgeVariant="success"
            />
            <KpiCard
              label="Transport Fleet"
              value={formatNumber(summary.transport.total_records)}
              subtext={`${formatNumber(summary.transport.buses)} Buses • ${formatNumber(summary.transport.fuel_logs)} Fuel Logs • ${formatNumber(summary.transport.renewals)} Renewals`}
              icon={<Bus className="h-5 w-5" />}
              accentClass="bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400"
              badgeText={summary.transport.status}
              badgeVariant="warning"
            />
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <Card className="lg:col-span-2">
              <CardHeader>
                <div>
                  <CardTitle>Department Record Counts</CardTitle>
                  <CardDescription>
                    Live record volume synchronized across campus systems
                  </CardDescription>
                </div>
                <Badge variant="default" className="font-mono">
                  {formatNumber(summary.system.total_records)} total
                </Badge>
              </CardHeader>
              <CardContent className="pt-2">
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={departmentDistData}
                      margin={{ top: 12, right: 20, left: 0, bottom: 8 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                      <XAxis
                        dataKey="name"
                        tick={{ fill: axisColor, fontSize: 12 }}
                        axisLine={{ stroke: gridColor }}
                        tickLine={false}
                      />
                      <YAxis
                        tick={{ fill: axisColor, fontSize: 12 }}
                        axisLine={false}
                        tickLine={false}
                        tickFormatter={(v) => formatNumber(v)}
                      />
                      <Tooltip
                        cursor={{ fill: isDark ? "rgba(148,163,184,0.08)" : "rgba(15,23,42,0.04)" }}
                        content={<ChartTooltip isDark={isDark} />}
                      />
                      <Bar dataKey="value" radius={[8, 8, 0, 0]} maxBarSize={72}>
                        {departmentDistData.map((entry) => (
                          <Cell key={entry.name} fill={entry.fill} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Maintenance Tickets</CardTitle>
                  <CardDescription>CCTV ticket resolution status</CardDescription>
                </div>
                <Badge variant="info" className="font-mono">
                  {formatNumber(summary.cctv.tickets)} total
                </Badge>
              </CardHeader>
              <CardContent className="pt-2">
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={cctvTicketDonutData.filter((d) => d.value > 0)}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={56}
                        outerRadius={82}
                        paddingAngle={3}
                        stroke="none"
                      >
                        {cctvTicketDonutData
                          .filter((d) => d.value > 0)
                          .map((entry) => (
                            <Cell key={entry.name} fill={entry.fill} />
                          ))}
                      </Pie>
                      <Tooltip content={<ChartTooltip isDark={isDark} />} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="grid grid-cols-2 gap-2.5 mt-2">
                  {cctvTicketDonutData.map((item) => (
                    <div
                      key={item.name}
                      className="flex items-center justify-between rounded-xl px-3 py-2 bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800"
                    >
                      <span className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
                        <span
                          className="h-2.5 w-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: item.fill }}
                        />
                        {item.name.replace(" Tickets", "")}
                      </span>
                      <span className="font-mono text-xs font-semibold text-slate-900 dark:text-white">
                        {formatNumber(item.value)}
                      </span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* System Mini Stats + Recent Sync History */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <Card className="lg:col-span-2">
              <CardHeader>
                <div>
                  <CardTitle>Recent Sync History</CardTitle>
                  <CardDescription>
                    Latest ingestion sessions from `/api/history`
                  </CardDescription>
                </div>
                <Badge variant="default" className="font-mono">
                  {history.length} recent
                </Badge>
              </CardHeader>
              <CardContent className="p-0">
                {history.length === 0 ? (
                  <div className="p-6 text-center text-sm text-slate-500 dark:text-slate-400">
                    No sync history entries recorded yet.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                          <th className="py-2.5 px-4 font-medium">Source / Software</th>
                          <th className="py-2.5 px-3 font-medium text-right">Fetched</th>
                          <th className="py-2.5 px-3 font-medium text-right">Inserted</th>
                          <th className="py-2.5 px-3 font-medium text-right">Updated</th>
                          <th className="py-2.5 px-3 font-medium text-right">Skipped</th>
                          <th className="py-2.5 px-4 font-medium text-right">Timestamp</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                        {history.map((item, idx) => {
                          const name = String(item.software_name ?? item.source_app ?? "Unknown");
                          const fetched = Number(item.fetched_count ?? item.fetched ?? 0);
                          const inserted = Number(item.inserted_count ?? item.inserted ?? 0);
                          const updated = Number(item.updated_count ?? item.updated ?? 0);
                          const skipped = Number(item.skipped_count ?? item.skipped ?? 0);
                          return (
                            <tr
                              key={item.id ?? `${name}-${idx}`}
                              className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                            >
                              <td className="py-2.5 px-4">
                                <span className="font-medium text-slate-800 dark:text-slate-200">
                                  {name}
                                </span>
                              </td>
                              <td className="py-2.5 px-3 text-right font-mono text-slate-600 dark:text-slate-300">
                                {formatNumber(fetched)}
                              </td>
                              <td className="py-2.5 px-3 text-right font-mono text-emerald-600 dark:text-emerald-400">
                                +{formatNumber(inserted)}
                              </td>
                              <td className="py-2.5 px-3 text-right font-mono text-amber-600 dark:text-amber-400">
                                ~{formatNumber(updated)}
                              </td>
                              <td className="py-2.5 px-3 text-right font-mono text-slate-500 dark:text-slate-400">
                                {formatNumber(skipped)}
                              </td>
                              <td
                                className="py-2.5 px-4 text-right text-slate-500 dark:text-slate-400 whitespace-nowrap"
                                title={formatDateTime(item.synced_at)}
                              >
                                {formatRelativeTime(item.synced_at)}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Platform Snapshot</CardTitle>
                  <CardDescription>Assistant & access activity</CardDescription>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-2.5">
                    <Users className="h-4 w-4 text-indigo-500" />
                    <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                      Registered Users
                    </span>
                  </div>
                  <span className="font-mono text-sm font-semibold text-slate-900 dark:text-white">
                    {formatNumber(summary.system.users_count)}
                  </span>
                </div>
                <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-2.5">
                    <MessageSquare className="h-4 w-4 text-cyan-500" />
                    <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                      AI Chat Sessions
                    </span>
                  </div>
                  <span className="font-mono text-sm font-semibold text-slate-900 dark:text-white">
                    {formatNumber(summary.system.sessions_count)}
                  </span>
                </div>
                <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-2.5">
                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                    <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                      Total AI Messages
                    </span>
                  </div>
                  <span className="font-mono text-sm font-semibold text-slate-900 dark:text-white">
                    {formatNumber(summary.system.messages_count)}
                  </span>
                </div>
                {auditSpend?.totalSpend !== undefined && auditSpend.totalSpend > 0 && (
                  <div className="p-3 rounded-xl bg-indigo-50/70 dark:bg-indigo-500/10 border border-indigo-100 dark:border-indigo-500/20">
                    <p className="text-[11px] font-medium text-indigo-700 dark:text-indigo-300">
                      {auditSpend.month ?? "Latest"} Total Spend
                    </p>
                    <p className="mt-0.5 text-lg font-bold font-mono text-indigo-900 dark:text-indigo-100">
                      {formatCompactCurrency(auditSpend.totalSpend)}
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </>
      )}

      {/* CCTV TAB */}
      {activeTab === "cctv" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
            <KpiCard
              label="Total CCTV Records"
              value={formatNumber(summary.cctv.total_records)}
              icon={<Database className="h-4 w-4" />}
              accentClass="bg-cyan-50 text-cyan-600 dark:bg-cyan-500/15 dark:text-cyan-400"
            />
            <KpiCard
              label="Cameras"
              value={formatNumber(summary.cctv.cameras)}
              icon={<Camera className="h-4 w-4" />}
              accentClass="bg-sky-50 text-sky-600 dark:bg-sky-500/15 dark:text-sky-400"
            />
            <KpiCard
              label="NVR / Storage"
              value={formatNumber(summary.cctv.nvrs)}
              icon={<HardDrive className="h-4 w-4" />}
              accentClass="bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400"
            />
            <KpiCard
              label="Biometrics"
              value={formatNumber(summary.cctv.biometrics)}
              icon={<Fingerprint className="h-4 w-4" />}
              accentClass="bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-400"
            />
            <KpiCard
              label="Network Switches"
              value={formatNumber(summary.cctv.switches)}
              icon={<Network className="h-4 w-4" />}
              accentClass="bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400"
            />
            <KpiCard
              label="Open Tickets"
              value={formatNumber(summary.cctv.open_tickets)}
              subtext={`of ${formatNumber(summary.cctv.tickets)} total`}
              icon={<Ticket className="h-4 w-4" />}
              accentClass="bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <Card className="lg:col-span-2">
              <CardHeader>
                <div>
                  <CardTitle>CCTV Asset Breakdown</CardTitle>
                  <CardDescription>{summary.cctv.chart.summary}</CardDescription>
                </div>
                <Badge variant="success" dot>
                  {summary.cctv.status}
                </Badge>
              </CardHeader>
              <CardContent className="pt-2">
                <div className="h-80 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={cctvChartData}
                      margin={{ top: 12, right: 20, left: 0, bottom: 8 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                      <XAxis
                        dataKey="name"
                        tick={{ fill: axisColor, fontSize: 12 }}
                        axisLine={{ stroke: gridColor }}
                        tickLine={false}
                      />
                      <YAxis
                        tick={{ fill: axisColor, fontSize: 12 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        cursor={{ fill: isDark ? "rgba(148,163,184,0.08)" : "rgba(15,23,42,0.04)" }}
                        content={<ChartTooltip isDark={isDark} />}
                      />
                      <Bar dataKey="value" radius={[8, 8, 0, 0]} maxBarSize={64}>
                        {cctvChartData.map((entry) => (
                          <Cell key={entry.name} fill={entry.fill} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Ticket Status</CardTitle>
                  <CardDescription>Open vs resolved maintenance tickets</CardDescription>
                </div>
              </CardHeader>
              <CardContent>
                <div className="h-60 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={cctvTicketDonutData.filter((d) => d.value > 0)}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={60}
                        outerRadius={88}
                        paddingAngle={3}
                        stroke="none"
                      >
                        {cctvTicketDonutData
                          .filter((d) => d.value > 0)
                          .map((entry) => (
                            <Cell key={entry.name} fill={entry.fill} />
                          ))}
                      </Pie>
                      <Tooltip content={<ChartTooltip isDark={isDark} />} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="space-y-2 mt-2">
                  {cctvTicketDonutData.map((d) => (
                    <div
                      key={d.name}
                      className="flex items-center justify-between text-xs px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/50"
                    >
                      <span className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: d.fill }}
                        />
                        {d.name}
                      </span>
                      <span className="font-mono font-semibold text-slate-900 dark:text-white">
                        {formatNumber(d.value)}
                      </span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* FOOD TAB */}
      {activeTab === "food" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
            <KpiCard
              label="Total Food Records"
              value={formatNumber(summary.food.total_records)}
              icon={<Database className="h-4 w-4" />}
              accentClass="bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400"
            />
            <KpiCard
              label="Menu Items"
              value={formatNumber(summary.food.menu_items)}
              icon={<Utensils className="h-4 w-4" />}
              accentClass="bg-teal-50 text-teal-600 dark:bg-teal-500/15 dark:text-teal-400"
            />
            <KpiCard
              label="Inventory Stock"
              value={formatNumber(summary.food.inventory_stock)}
              icon={<Package className="h-4 w-4" />}
              accentClass="bg-cyan-50 text-cyan-600 dark:bg-cyan-500/15 dark:text-cyan-400"
            />
            <KpiCard
              label="Purchase Requests"
              value={formatNumber(summary.food.purchase_requests)}
              icon={<ShoppingCart className="h-4 w-4" />}
              accentClass="bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400"
            />
            <KpiCard
              label="Material Requests"
              value={formatNumber(summary.food.material_requests)}
              icon={<FileCheck2 className="h-4 w-4" />}
              accentClass="bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-400"
            />
            <KpiCard
              label="Active Vendors"
              value={formatNumber(summary.food.vendors)}
              subtext={
                auditSpend?.foodSpend
                  ? `${formatCompactCurrency(auditSpend.foodSpend)} latest mo.`
                  : undefined
              }
              icon={<Store className="h-4 w-4" />}
              accentClass="bg-pink-50 text-pink-600 dark:bg-pink-500/15 dark:text-pink-400"
            />
          </div>

          <Card>
            <CardHeader>
              <div>
                <CardTitle>Food & Catering Supply Chain Breakdown</CardTitle>
                <CardDescription>{summary.food.chart.summary}</CardDescription>
              </div>
              <Badge variant="success" dot>
                {summary.food.status}
              </Badge>
            </CardHeader>
            <CardContent className="pt-2">
              <div className="h-80 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={foodChartData}
                    margin={{ top: 12, right: 20, left: 0, bottom: 8 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                    <XAxis
                      dataKey="name"
                      tick={{ fill: axisColor, fontSize: 12 }}
                      axisLine={{ stroke: gridColor }}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fill: axisColor, fontSize: 12 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      cursor={{ fill: isDark ? "rgba(148,163,184,0.08)" : "rgba(15,23,42,0.04)" }}
                      content={<ChartTooltip isDark={isDark} />}
                    />
                    <Bar dataKey="value" radius={[8, 8, 0, 0]} maxBarSize={72}>
                      {foodChartData.map((entry) => (
                        <Cell key={entry.name} fill={entry.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* TRANSPORT TAB */}
      {activeTab === "transport" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <KpiCard
              label="Total Fleet Records"
              value={formatNumber(summary.transport.total_records)}
              icon={<Database className="h-4 w-4" />}
              accentClass="bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400"
            />
            <KpiCard
              label="Active Buses"
              value={formatNumber(summary.transport.buses)}
              subtext={`${formatNumber(summary.transport.drivers)} assigned drivers`}
              icon={<Bus className="h-4 w-4" />}
              accentClass="bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400"
            />
            <KpiCard
              label="Fuel Logs"
              value={formatNumber(summary.transport.fuel_logs)}
              subtext={
                auditSpend?.fuelSpend
                  ? `${formatCompactCurrency(auditSpend.fuelSpend)} latest mo.`
                  : undefined
              }
              icon={<Fuel className="h-4 w-4" />}
              accentClass="bg-cyan-50 text-cyan-600 dark:bg-cyan-500/15 dark:text-cyan-400"
            />
            <KpiCard
              label="Service Renewals"
              value={formatNumber(summary.transport.renewals)}
              icon={<FileCheck2 className="h-4 w-4" />}
              accentClass="bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-400"
            />
            <KpiCard
              label="Avg Seats / Bus"
              value={formatNumber(summary.transport.avg_capacity)}
              icon={<Users className="h-4 w-4" />}
              accentClass="bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400"
            />
          </div>

          <Card>
            <CardHeader>
              <div>
                <CardTitle>Transport Fleet Metrics</CardTitle>
                <CardDescription>{summary.transport.chart.summary}</CardDescription>
              </div>
              <Badge variant="warning" dot>
                {summary.transport.status}
              </Badge>
            </CardHeader>
            <CardContent className="pt-2">
              <div className="h-80 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={transportChartData}
                    margin={{ top: 12, right: 20, left: 0, bottom: 8 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                    <XAxis
                      dataKey="name"
                      tick={{ fill: axisColor, fontSize: 12 }}
                      axisLine={{ stroke: gridColor }}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fill: axisColor, fontSize: 12 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      cursor={{ fill: isDark ? "rgba(148,163,184,0.08)" : "rgba(15,23,42,0.04)" }}
                      content={<ChartTooltip isDark={isDark} />}
                    />
                    <Bar dataKey="value" radius={[8, 8, 0, 0]} maxBarSize={72}>
                      {transportChartData.map((entry) => (
                        <Cell key={entry.name} fill={entry.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
