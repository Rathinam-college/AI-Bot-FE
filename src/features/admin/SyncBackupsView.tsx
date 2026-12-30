import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  CloudDownload,
  Database,
  FileArchive,
  FolderSync,
  HardDriveUpload,
  History,
  RefreshCw,
  Settings2,
  Trash2,
  Upload,
  UtensilsCrossed,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { api, ApiError } from "@/lib/api";
import type {
  FoodTrackerStatusResponse,
  HexTorqStatusResponse,
  RefreshSyncResponse,
  SqlImportHistoryItem,
  SqlUploadResponse,
} from "@/types/api";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  Input,
  Modal,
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
  });
}

function asArray<T>(val: unknown): T[] {
  return Array.isArray(val) ? (val as T[]) : [];
}

function asNumber(val: unknown): number {
  return typeof val === "number" && Number.isFinite(val) ? val : 0;
}

export function SyncBackupsView() {
  const { isAdmin, hasPermission } = useAuth();
  const { showToast } = useToast();

  // Manual Refresh Point Sync
  const [refreshing, setRefreshing] = useState(false);
  const [lastRefresh, setLastRefresh] = useState<RefreshSyncResponse | null>(null);

  // HexTorq state
  const [hexStatus, setHexStatus] = useState<HexTorqStatusResponse | null>(null);
  const [hexLoading, setHexLoading] = useState(true);
  const [hexSyncing, setHexSyncing] = useState(false);
  const [hexShowConfig, setHexShowConfig] = useState(false);
  const [hexSaving, setHexSaving] = useState(false);
  const [hexForm, setHexForm] = useState({
    api_url: "https://git-pipeline.metatronhost.in/cloud-console/api",
    email: "",
    password: "",
    target_databases: "rgu_cctv,rgu_food_db,rgu_transport_db",
    daily_sync_hour: 5,
    daily_sync_minute: 0,
    sync_now: true,
  });

  // Food Tracker state
  const [foodStatus, setFoodStatus] = useState<FoodTrackerStatusResponse | null>(null);
  const [foodLoading, setFoodLoading] = useState(true);
  const [foodSyncing, setFoodSyncing] = useState(false);
  const [foodShowConfig, setFoodShowConfig] = useState(false);
  const [foodSaving, setFoodSaving] = useState(false);
  const [foodForm, setFoodForm] = useState({
    api_url: "https://www.rguedu.in/food_tracker/api",
    username: "",
    password: "",
    token: "",
    sync_now: true,
  });

  // SQL Upload & Imports
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [lastUpload, setLastUpload] = useState<SqlUploadResponse | null>(null);
  const [importingDumps, setImportingDumps] = useState(false);
  const [imports, setImports] = useState<SqlImportHistoryItem[]>([]);
  const [importsLoading, setImportsLoading] = useState(true);

  // Danger Zone: Clear Database
  const [clearModalOpen, setClearModalOpen] = useState(false);
  const [clearConfirmText, setClearConfirmText] = useState("");
  const [clearingDb, setClearingDb] = useState(false);

  const loadHexStatus = useCallback(async () => {
    setHexLoading(true);
    try {
      const res = await api.getHexTorqStatus();
      setHexStatus(res);
    } catch {
      setHexStatus(null);
    } finally {
      setHexLoading(false);
    }
  }, []);

  const loadFoodStatus = useCallback(async () => {
    setFoodLoading(true);
    try {
      const res = await api.getFoodTrackerStatus();
      setFoodStatus(res);
    } catch {
      setFoodStatus(null);
    } finally {
      setFoodLoading(false);
    }
  }, []);

  const loadImports = useCallback(async () => {
    setImportsLoading(true);
    try {
      const res = await api.getImports(20);
      setImports(Array.isArray(res.imports) ? res.imports : []);
    } catch {
      setImports([]);
    } finally {
      setImportsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadHexStatus();
    void loadFoodStatus();
    void loadImports();
  }, [loadHexStatus, loadFoodStatus, loadImports]);

  const handleRefreshSync = async () => {
    setRefreshing(true);
    try {
      const res = await api.refreshSync();
      setLastRefresh(res);
      showToast(
        `+${res.totals.inserted} inserted, ~${res.totals.updated} updated, =${res.totals.skipped} skipped.`,
        "success",
        "Refresh Point Sync complete"
      );
      void loadHexStatus();
      void loadImports();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Refresh point sync failed.";
      showToast(msg, "error", "Sync error");
    } finally {
      setRefreshing(false);
    }
  };

  const handleHexSyncNow = async (triggerFresh = false) => {
    setHexSyncing(true);
    try {
      const res = await api.syncHexTorqBackup(triggerFresh, false);
      const statusStr = typeof res.status === "string" ? res.status : "done";
      showToast(
        `HexTorq backup sync finished (${statusStr}).`,
        statusStr === "error" ? "warning" : "success",
        "HexTorq Sync"
      );
      await loadHexStatus();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "HexTorq backup sync failed.";
      showToast(msg, "error", "HexTorq error");
    } finally {
      setHexSyncing(false);
    }
  };

  const handleHexSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hexForm.email.trim() || !hexForm.password.trim()) {
      showToast("Email and password are required.", "warning");
      return;
    }
    setHexSaving(true);
    try {
      await api.configureHexTorq({
        api_url: hexForm.api_url.trim(),
        email: hexForm.email.trim(),
        password: hexForm.password,
        target_databases: hexForm.target_databases.trim(),
        daily_sync_hour: Number(hexForm.daily_sync_hour) || 5,
        daily_sync_minute: Number(hexForm.daily_sync_minute) || 0,
        sync_now: hexForm.sync_now,
      });
      showToast("HexTorq configuration saved.", "success", "Configured");
      setHexShowConfig(false);
      setHexForm((prev) => ({ ...prev, password: "" }));
      await loadHexStatus();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Failed to save HexTorq config.";
      showToast(msg, "error", "Configuration error");
    } finally {
      setHexSaving(false);
    }
  };

  const handleFoodSyncNow = async () => {
    setFoodSyncing(true);
    try {
      const res = await api.syncFoodTracker();
      const statusStr = typeof res.status === "string" ? res.status : "done";
      showToast(
        `Food Tracker API sync completed (${statusStr}).`,
        statusStr === "error" ? "warning" : "success",
        "Food Tracker Sync"
      );
      await loadFoodStatus();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Food Tracker sync failed.";
      showToast(msg, "error", "Food Tracker error");
    } finally {
      setFoodSyncing(false);
    }
  };

  const handleFoodSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!foodForm.token.trim() && !(foodForm.username.trim() && foodForm.password.trim())) {
      showToast("Provide either username + password or an API token.", "warning");
      return;
    }
    setFoodSaving(true);
    try {
      await api.configureFoodTracker({
        api_url: foodForm.api_url.trim(),
        username: foodForm.username.trim() || undefined,
        password: foodForm.password || undefined,
        token: foodForm.token.trim() || undefined,
        sync_now: foodForm.sync_now,
      });
      showToast("Food Tracker configuration saved.", "success", "Configured");
      setFoodShowConfig(false);
      setFoodForm((prev) => ({ ...prev, password: "", token: "" }));
      await loadFoodStatus();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Failed to save Food Tracker config.";
      showToast(msg, "error", "Configuration error");
    } finally {
      setFoodSaving(false);
    }
  };

  const uploadFile = async (file: File) => {
    const lower = file.name.toLowerCase();
    if (!lower.endsWith(".sql") && !lower.endsWith(".zip")) {
      showToast("Only .sql or .zip backup files are supported.", "warning", "Unsupported file");
      return;
    }
    setUploading(true);
    try {
      const res = await api.uploadSqlBackup(file);
      setLastUpload(res);
      showToast(res.message || `Uploaded ${file.name}.`, "success", "Backup ingested");
      await loadImports();
      void loadHexStatus();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Upload failed.";
      showToast(msg, "error", "Upload error");
    } finally {
      setUploading(false);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void uploadFile(file);
  };

  const handleImportAllDumps = async () => {
    setImportingDumps(true);
    try {
      const res = await api.importAllDumps();
      const message = typeof res.message === "string" ? res.message : "SQL dumps processed.";
      showToast(message, "success", "Dumps imported");
      await loadImports();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Failed to import dumps.";
      showToast(msg, "error", "Import failed");
    } finally {
      setImportingDumps(false);
    }
  };

  const handleClearDatabase = async () => {
    if (clearConfirmText.trim() !== "CLEAR DATABASE") return;
    setClearingDb(true);
    try {
      const res = await api.clearDatabase();
      showToast(res.message || "Database cleared.", "success", "Database purged");
      setClearModalOpen(false);
      setClearConfirmText("");
      setLastRefresh(null);
      setLastUpload(null);
      void loadHexStatus();
      void loadFoodStatus();
      void loadImports();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Failed to clear database.";
      showToast(msg, "error", "Clear failed");
    } finally {
      setClearingDb(false);
    }
  };

  const hexOverview = hexStatus?.overview || {};
  const hexTableCount = asNumber(hexOverview.table_count);
  const hexTotalRows = asNumber(hexOverview.total_rows);
  const hexRecentSyncs = asArray<Record<string, unknown>>(hexOverview.recent_syncs);
  const latestHexSync = hexRecentSyncs[0] || null;
  const canUploadSql = isAdmin || hasPermission("upload_sql");
  const canClearDb = isAdmin || hasPermission("clear_db");

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
            <FolderSync className="h-5 w-5 text-indigo-500" />
            Sync &amp; Backups
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Orchestrate Refresh Point differential syncs, automated HexTorq backups, Food Tracker pulls, and SQL dumps.
          </p>
        </div>
        <Button
          variant="primary"
          size="sm"
          loading={refreshing}
          onClick={() => void handleRefreshSync()}
          leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
        >
          Run Refresh Point Sync
        </Button>
      </div>

      {/* 1. Manual Refresh Point Sync Card */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-100 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400">
              <RefreshCw className="h-4 w-4" />
            </div>
            <div>
              <CardTitle>Manual Refresh Point Sync</CardTitle>
              <CardDescription>
                Runs deterministic SHA-256 differential upsert across configured departmental sources.
              </CardDescription>
            </div>
          </div>
          <Button
            size="sm"
            variant="secondary"
            loading={refreshing}
            onClick={() => void handleRefreshSync()}
            leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
          >
            Sync All
          </Button>
        </CardHeader>
        <CardContent>
          {!lastRefresh ? (
            <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-700/80 p-5 text-center text-xs text-slate-500 dark:text-slate-400">
              Trigger a Refresh Point Sync to view live Inserted / Updated / Skipped metrics per app.
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-800/80 px-4 py-3">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    Status: {lastRefresh.status}
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    {formatTimestamp(lastRefresh.synced_at)}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="success">+{lastRefresh.totals.inserted} Inserted</Badge>
                  <Badge variant="info">~{lastRefresh.totals.updated} Updated</Badge>
                  <Badge variant="default">={lastRefresh.totals.skipped} Skipped</Badge>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {Object.entries(lastRefresh.per_software || {}).map(([app, stats]) => (
                  <div
                    key={app}
                    className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/40 p-3.5 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {app}
                      </span>
                      <Badge variant={stats.error ? "danger" : "success"} size="sm">
                        {stats.error ? "Error" : stats.status || "Synced"}
                      </Badge>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <Badge variant="success" size="sm">+{stats.inserted ?? 0}</Badge>
                      <Badge variant="info" size="sm">~{stats.updated ?? 0}</Badge>
                      <Badge variant="default" size="sm">={stats.skipped ?? 0}</Badge>
                    </div>
                    {stats.error && (
                      <p className="text-[11px] text-rose-600 dark:text-rose-400 truncate">
                        {stats.error}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 2. Automated Integrations Grid: HexTorq + Food Tracker */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* HexTorq Cloud Console */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-cyan-100 dark:bg-cyan-500/15 text-cyan-600 dark:text-cyan-400">
                <CloudDownload className="h-4 w-4" />
              </div>
              <div>
                <CardTitle>HexTorq Cloud Console</CardTitle>
                <CardDescription>Automated backup ZIP mirror into database tables.</CardDescription>
              </div>
            </div>
            <Badge variant={hexStatus?.configured ? "success" : "warning"} dot>
              {hexStatus?.configured ? "Configured" : "Not configured"}
            </Badge>
          </CardHeader>
          <CardContent className="space-y-4">
            {hexLoading ? (
              <div className="space-y-2">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-8 w-2/3" />
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-800/80 p-3">
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Mirrored Tables</p>
                    <p className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                      {hexTableCount.toLocaleString()}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-800/80 p-3">
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Total Mirrored Rows</p>
                    <p className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                      {hexTotalRows.toLocaleString()}
                    </p>
                  </div>
                </div>

                {latestHexSync ? (
                  <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 p-3.5 text-xs space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5 truncate">
                        <FileArchive className="h-3.5 w-3.5 text-cyan-500 shrink-0" />
                        {String(latestHexSync.archive_name || latestHexSync.sql_filename || "Latest archive")}
                      </span>
                      <Badge variant="outline" size="sm">
                        {String(latestHexSync.status || "synced")}
                      </Badge>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Synced: {formatTimestamp(String(latestHexSync.synced_at || ""))}
                    </p>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      <Badge variant="success" size="sm">+{asNumber(latestHexSync.rows_inserted)} ins</Badge>
                      <Badge variant="info" size="sm">~{asNumber(latestHexSync.rows_updated)} upd</Badge>
                      <Badge variant="default" size="sm">={asNumber(latestHexSync.rows_skipped)} skp</Badge>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    No HexTorq backup archive synced yet.
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    size="sm"
                    variant="primary"
                    loading={hexSyncing}
                    onClick={() => void handleHexSyncNow(false)}
                    leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
                  >
                    Sync Now
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={hexSyncing}
                    onClick={() => void handleHexSyncNow(true)}
                  >
                    Trigger Fresh
                  </Button>
                  {isAdmin && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setHexShowConfig((p) => !p)}
                      leftIcon={<Settings2 className="h-3.5 w-3.5" />}
                    >
                      {hexShowConfig ? "Hide Config" : "Configure"}
                    </Button>
                  )}
                </div>

                {hexShowConfig && isAdmin && (
                  <form
                    onSubmit={(e) => void handleHexSaveConfig(e)}
                    className="space-y-3 pt-3 border-t border-slate-100 dark:border-slate-800/80"
                  >
                    <Input
                      label="API URL"
                      value={hexForm.api_url}
                      onChange={(e) => setHexForm((p) => ({ ...p, api_url: e.target.value }))}
                      required
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <Input
                        label="Email"
                        type="email"
                        value={hexForm.email}
                        onChange={(e) => setHexForm((p) => ({ ...p, email: e.target.value }))}
                        placeholder="admin@company.com"
                        required
                      />
                      <Input
                        label="Password"
                        type="password"
                        value={hexForm.password}
                        onChange={(e) => setHexForm((p) => ({ ...p, password: e.target.value }))}
                        required
                      />
                    </div>
                    <Input
                      label="Target Databases (comma-separated)"
                      value={hexForm.target_databases}
                      onChange={(e) =>
                        setHexForm((p) => ({ ...p, target_databases: e.target.value }))
                      }
                    />
                    <div className="grid grid-cols-2 gap-3">
                      <Input
                        label="Daily Hour (0-23)"
                        type="number"
                        min={0}
                        max={23}
                        value={hexForm.daily_sync_hour}
                        onChange={(e) =>
                          setHexForm((p) => ({ ...p, daily_sync_hour: Number(e.target.value) }))
                        }
                      />
                      <Input
                        label="Daily Minute (0-59)"
                        type="number"
                        min={0}
                        max={59}
                        value={hexForm.daily_sync_minute}
                        onChange={(e) =>
                          setHexForm((p) => ({ ...p, daily_sync_minute: Number(e.target.value) }))
                        }
                      />
                    </div>
                    <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                      <input
                        type="checkbox"
                        checked={hexForm.sync_now}
                        onChange={(e) => setHexForm((p) => ({ ...p, sync_now: e.target.checked }))}
                        className="rounded border-slate-300 text-indigo-600"
                      />
                      Run backup sync immediately after saving
                    </label>
                    <Button type="submit" size="sm" loading={hexSaving}>
                      Save HexTorq Config
                    </Button>
                  </form>
                )}
              </>
            )}
          </CardContent>
        </Card>

        {/* Food Tracker Live API */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-100 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                <UtensilsCrossed className="h-4 w-4" />
              </div>
              <div>
                <CardTitle>Food Tracker Live API</CardTitle>
                <CardDescription>Pull live procurement, items, and vendor rows.</CardDescription>
              </div>
            </div>
            <Badge variant={foodStatus?.configured ? "success" : "warning"} dot>
              {foodStatus?.configured ? "Configured" : "Not configured"}
            </Badge>
          </CardHeader>
          <CardContent className="space-y-4">
            {foodLoading ? (
              <div className="space-y-2">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-8 w-2/3" />
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {Object.entries(foodStatus?.table_counts || {}).map(([tbl, count]) => (
                    <div
                      key={tbl}
                      className="rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-800/80 p-2.5"
                    >
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                        {tbl.replace(/^food_/, "").replace(/_/g, " ")}
                      </p>
                      <p className="text-base font-bold text-slate-900 dark:text-white mt-0.5">
                        {Number(count).toLocaleString()}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    size="sm"
                    variant="success"
                    loading={foodSyncing}
                    onClick={() => void handleFoodSyncNow()}
                    leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
                  >
                    Sync Now
                  </Button>
                  {isAdmin && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setFoodShowConfig((p) => !p)}
                      leftIcon={<Settings2 className="h-3.5 w-3.5" />}
                    >
                      {foodShowConfig ? "Hide Config" : "Configure"}
                    </Button>
                  )}
                </div>

                {foodShowConfig && isAdmin && (
                  <form
                    onSubmit={(e) => void handleFoodSaveConfig(e)}
                    className="space-y-3 pt-3 border-t border-slate-100 dark:border-slate-800/80"
                  >
                    <Input
                      label="API URL"
                      value={foodForm.api_url}
                      onChange={(e) => setFoodForm((p) => ({ ...p, api_url: e.target.value }))}
                      required
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <Input
                        label="Username (optional if token set)"
                        value={foodForm.username}
                        onChange={(e) => setFoodForm((p) => ({ ...p, username: e.target.value }))}
                      />
                      <Input
                        label="Password"
                        type="password"
                        value={foodForm.password}
                        onChange={(e) => setFoodForm((p) => ({ ...p, password: e.target.value }))}
                      />
                    </div>
                    <Input
                      label="Bearer Token (optional)"
                      type="password"
                      value={foodForm.token}
                      onChange={(e) => setFoodForm((p) => ({ ...p, token: e.target.value }))}
                      placeholder="Paste API token if using token auth"
                    />
                    <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                      <input
                        type="checkbox"
                        checked={foodForm.sync_now}
                        onChange={(e) => setFoodForm((p) => ({ ...p, sync_now: e.target.checked }))}
                        className="rounded border-slate-300 text-indigo-600"
                      />
                      Run Food Tracker sync immediately after saving
                    </label>
                    <Button type="submit" size="sm" loading={foodSaving}>
                      Save Food Tracker Config
                    </Button>
                  </form>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* 3. Drag-and-Drop SQL/ZIP Backup Uploader + Imports History */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-100 dark:bg-violet-500/15 text-violet-600 dark:text-violet-400">
              <HardDriveUpload className="h-4 w-4" />
            </div>
            <div>
              <CardTitle>SQL &amp; ZIP Backup Uploader</CardTitle>
              <CardDescription>
                Upload .sql dumps or .zip archives to mirror schemas and ingest records.
              </CardDescription>
            </div>
          </div>
          <Button
            size="sm"
            variant="outline"
            loading={importingDumps}
            disabled={!canUploadSql}
            onClick={() => void handleImportAllDumps()}
            leftIcon={<Database className="h-3.5 w-3.5" />}
          >
            Import All Dumps
          </Button>
        </CardHeader>
        <CardContent className="space-y-5">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={handleDrop}
            onClick={() => canUploadSql && fileInputRef.current?.click()}
            className={`relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-8 text-center transition-all ${
              !canUploadSql
                ? "opacity-60 cursor-not-allowed border-slate-200 dark:border-slate-800"
                : dragActive
                ? "cursor-pointer border-indigo-500 bg-indigo-50/70 dark:bg-indigo-500/10"
                : "cursor-pointer border-slate-200 dark:border-slate-700 hover:border-indigo-400 dark:hover:border-indigo-500/60 hover:bg-slate-50/60 dark:hover:bg-slate-800/30"
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".sql,.zip"
              className="hidden"
              disabled={!canUploadSql || uploading}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void uploadFile(file);
                e.target.value = "";
              }}
            />
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-100 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 mb-3">
              <Upload className="h-6 w-6" />
            </div>
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {uploading ? "Uploading & analyzing backup..." : "Drop a .sql or .zip backup here"}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {canUploadSql
                ? "or click to browse from your computer"
                : "Requires Upload SQL permission"}
            </p>
          </div>

          {lastUpload && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50/70 dark:bg-emerald-500/10 px-4 py-3 text-xs">
              <div className="min-w-0">
                <p className="font-semibold text-emerald-800 dark:text-emerald-300 truncate">
                  {lastUpload.filename} ({lastUpload.department})
                </p>
                <p className="text-emerald-700/80 dark:text-emerald-300/80 mt-0.5">
                  {lastUpload.message}
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <Badge variant="success">+{lastUpload.inserted}</Badge>
                <Badge variant="info">~{lastUpload.updated}</Badge>
                <Badge variant="default">={lastUpload.skipped}</Badge>
              </div>
            </div>
          )}

          {/* Imports History Table */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <History className="h-3.5 w-3.5 text-slate-400" />
                Imports History
              </h4>
              <Button
                variant="ghost"
                size="xs"
                onClick={() => void loadImports()}
                loading={importsLoading}
              >
                Refresh
              </Button>
            </div>
            {importsLoading ? (
              <Skeleton className="h-28 w-full" />
            ) : imports.length === 0 ? (
              <EmptyState
                icon={<FileArchive className="h-5 w-5" />}
                title="No SQL imports yet"
                description="Uploaded backups and analyzed SQL dumps will appear here."
              />
            ) : (
              <div className="overflow-x-auto rounded-xl border border-slate-200/80 dark:border-slate-800">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 text-slate-500 dark:text-slate-400">
                      <th className="py-2.5 px-4 font-semibold">Filename</th>
                      <th className="py-2.5 px-3 font-semibold">Department</th>
                      <th className="py-2.5 px-3 font-semibold">Status</th>
                      <th className="py-2.5 px-3 font-semibold">Metrics</th>
                      <th className="py-2.5 px-4 font-semibold">Imported At</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                    {imports.map((item, idx) => (
                      <tr key={item.id ?? idx} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30">
                        <td className="py-2.5 px-4 font-medium text-slate-900 dark:text-slate-100">
                          {item.filename || "—"}
                        </td>
                        <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300">
                          {item.department || "General"}
                        </td>
                        <td className="py-2.5 px-3">
                          <Badge
                            variant={
                              item.status === "failed" || item.status === "error"
                                ? "danger"
                                : "success"
                            }
                            size="sm"
                          >
                            {item.status || "success"}
                          </Badge>
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="flex flex-wrap gap-1">
                            <Badge variant="success" size="sm">+{item.inserted ?? 0}</Badge>
                            <Badge variant="info" size="sm">~{item.updated ?? 0}</Badge>
                            <Badge variant="default" size="sm">={item.skipped ?? 0}</Badge>
                          </div>
                        </td>
                        <td className="py-2.5 px-4 text-slate-500 dark:text-slate-400 whitespace-nowrap">
                          {formatTimestamp(item.imported_at || item.created_at)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* 4. Danger Zone */}
      <Card className="border-rose-200/80 dark:border-rose-500/30">
        <CardHeader className="border-rose-100 dark:border-rose-500/20">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-100 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400">
              <AlertTriangle className="h-4 w-4" />
            </div>
            <div>
              <CardTitle className="text-rose-700 dark:text-rose-400">Danger Zone</CardTitle>
              <CardDescription>
                Irreversible administrative actions that permanently affect campus data.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Clear Entire Database
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Purges all synced records, history logs, and domain table rows from the local database.
            </p>
          </div>
          <Button
            variant="danger"
            size="sm"
            disabled={!canClearDb}
            onClick={() => {
              setClearConfirmText("");
              setClearModalOpen(true);
            }}
            leftIcon={<Trash2 className="h-3.5 w-3.5" />}
          >
            Clear Database
          </Button>
        </CardContent>
      </Card>

      {/* Clear Database Typed Confirmation Modal */}
      <Modal
        open={clearModalOpen}
        onClose={() => setClearModalOpen(false)}
        size="sm"
        title="Confirm Database Purge"
        description="This action cannot be undone. All synced records and history will be deleted."
        footer={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setClearModalOpen(false)}
              disabled={clearingDb}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              size="sm"
              loading={clearingDb}
              disabled={clearConfirmText.trim() !== "CLEAR DATABASE"}
              onClick={() => void handleClearDatabase()}
              leftIcon={<Trash2 className="h-3.5 w-3.5" />}
            >
              Permanently Clear
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <div className="rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 p-3 text-xs text-rose-700 dark:text-rose-300">
            To confirm, type <span className="font-mono font-bold">CLEAR DATABASE</span> below.
          </div>
          <Input
            label="Confirmation Phrase"
            placeholder="CLEAR DATABASE"
            value={clearConfirmText}
            onChange={(e) => setClearConfirmText(e.target.value)}
            autoFocus
          />
        </div>
      </Modal>
    </div>
  );
}
