import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  Check,
  ChevronLeft,
  ChevronRight,
  Code2,
  Copy,
  Database,
  Eye,
  Filter,
  RefreshCw,
  Search,
  X,
} from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  EmptyState,
  Input,
  Modal,
  Select,
  Skeleton,
  useToast,
} from "@/components/ui";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";
import type { SoftwareRecord } from "@/types/api";
import { formatDateTime, formatNumber, safeParsePayload } from "./formatters";

const PAGE_SIZES = [25, 50, 100];

const DEPT_BADGE_VARIANT: Record<string, "info" | "success" | "warning" | "purple" | "default"> = {
  CCTV: "info",
  Food: "success",
  Transport: "warning",
};

function getPayloadPreview(parsed: Record<string, unknown>): string {
  const priorityKeys = [
    "name",
    "item_name",
    "vehicle_number",
    "driver_name",
    "title",
    "camera_name",
    "location",
    "vendor_name",
    "status",
    "description",
  ];
  const parts: string[] = [];
  for (const key of priorityKeys) {
    const val = parsed[key];
    if (val !== undefined && val !== null && String(val).trim() !== "") {
      parts.push(`${key}: ${String(val)}`);
      if (parts.length >= 3) break;
    }
  }
  if (parts.length === 0) {
    for (const [k, v] of Object.entries(parsed)) {
      if (k === "id" || k === "entity_type") continue;
      if (v !== undefined && v !== null && String(v).trim() !== "") {
        parts.push(`${k}: ${String(v)}`);
        if (parts.length >= 3) break;
      }
    }
  }
  return parts.join(" • ") || "—";
}

export function RecordsInspectorView() {
  const { showToast: toast } = useToast();
  const [departments, setDepartments] = useState<string[]>(["CCTV", "Food", "Transport"]);
  const [selectedDept, setSelectedDept] = useState<string>("ALL");
  const [selectedEntity, setSelectedEntity] = useState<string>("ALL");
  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  const [records, setRecords] = useState<SoftwareRecord[]>([]);
  const [totalServer, setTotalServer] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeRecord, setActiveRecord] = useState<SoftwareRecord | null>(null);
  const [copied, setCopied] = useState(false);

  // Debounce search query for smooth filtering over large datasets
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearchQuery(searchInput.trim().toLowerCase());
      setPage(1);
    }, 180);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    api
      .getDepartments()
      .then((res) => {
        const names = Object.keys(res.departments ?? {});
        if (names.length > 0) setDepartments(names);
      })
      .catch(() => {
        // keep default department names
      });
  }, []);

  const loadRecords = useCallback(async (dept: string) => {
    setLoading(true);
    setError(null);
    try {
      const appParam = dept === "ALL" ? undefined : dept;
      const res = await api.getRecords(appParam);
      setRecords(res.records ?? []);
      setTotalServer(res.total ?? (res.records?.length ?? 0));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load records.");
      setRecords([]);
      setTotalServer(0);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setSelectedEntity("ALL");
    setPage(1);
    void loadRecords(selectedDept);
  }, [selectedDept, loadRecords]);

  // Dynamic entity_type / table_name options
  const entityOptions = useMemo(() => {
    const set = new Set<string>();
    for (const r of records) {
      const key = String(r.entity_type || r.table_name || "").trim();
      if (key) set.add(key);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [records]);

  const filteredRecords = useMemo(() => {
    return records.filter((rec) => {
      if (selectedEntity !== "ALL") {
        const key = String(rec.entity_type || rec.table_name || "").trim();
        if (key !== selectedEntity) return false;
      }
      if (searchQuery) {
        const idMatch = String(rec.record_id ?? "").toLowerCase().includes(searchQuery);
        const appMatch = String(rec.source_app ?? "").toLowerCase().includes(searchQuery);
        const entMatch = String(rec.entity_type ?? "").toLowerCase().includes(searchQuery);
        const tblMatch = String(rec.table_name ?? "").toLowerCase().includes(searchQuery);
        if (idMatch || appMatch || entMatch || tblMatch) return true;
        const rawPayload = rec.payload_json ?? rec.payload;
        const payloadStr =
          typeof rawPayload === "string"
            ? rawPayload.toLowerCase()
            : JSON.stringify(rawPayload ?? {}).toLowerCase();
        return payloadStr.includes(searchQuery);
      }
      return true;
    });
  }, [records, selectedEntity, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredRecords.length / pageSize));
  const safePage = Math.min(page, totalPages);

  const pageSlice = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredRecords.slice(start, start + pageSize);
  }, [filteredRecords, safePage, pageSize]);

  const activeParsedPayload = useMemo(() => {
    if (!activeRecord) return {};
    return safeParsePayload(activeRecord.payload_json ?? activeRecord.payload);
  }, [activeRecord]);

  const activePrettyJson = useMemo(() => {
    if (!activeRecord) return "";
    return JSON.stringify(activeParsedPayload, null, 2);
  }, [activeRecord, activeParsedPayload]);

  const handleCopyJson = async () => {
    if (!activePrettyJson) return;
    try {
      await navigator.clipboard.writeText(activePrettyJson);
      setCopied(true);
      toast("JSON payload copied to clipboard", "success");
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      toast("Unable to copy to clipboard", "error");
    }
  };

  const resetFilters = () => {
    setSelectedDept("ALL");
    setSelectedEntity("ALL");
    setSearchInput("");
    setSearchQuery("");
    setPage(1);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Records Inspector
            </h1>
            <Badge variant="info" className="font-mono">
              {formatNumber(filteredRecords.length)}
              {filteredRecords.length !== totalServer ? ` / ${formatNumber(totalServer)}` : ""} rows
            </Badge>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Browse, filter, and inspect raw JSON payloads across every synchronized database record
          </p>
        </div>

        <Button
          variant="secondary"
          size="sm"
          loading={loading}
          leftIcon={<RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} />}
          onClick={() => void loadRecords(selectedDept)}
        >
          Reload Records
        </Button>
      </div>

      {/* Filter Bar */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col lg:flex-row gap-3">
            <div className="relative flex-1 min-w-0">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <Input
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search by Record ID, entity type, table, or payload content..."
                className="pl-9 pr-8"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput("");
                    setSearchQuery("");
                  }}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5">
              <div className="w-full sm:w-44">
                <Select
                  value={selectedDept}
                  onChange={(e) => setSelectedDept(e.target.value)}
                  aria-label="Filter by department"
                >
                  <option value="ALL">All Departments</option>
                  {departments.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="w-full sm:w-52">
                <Select
                  value={selectedEntity}
                  onChange={(e) => {
                    setSelectedEntity(e.target.value);
                    setPage(1);
                  }}
                  aria-label="Filter by entity type"
                >
                  <option value="ALL">All Entity Types ({entityOptions.length})</option>
                  {entityOptions.map((ent) => (
                    <option key={ent} value={ent}>
                      {ent}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="w-28 shrink-0">
                <Select
                  value={String(pageSize)}
                  onChange={(e) => {
                    setPageSize(Number(e.target.value));
                    setPage(1);
                  }}
                  aria-label="Rows per page"
                >
                  {PAGE_SIZES.map((sz) => (
                    <option key={sz} value={sz}>
                      {sz} / page
                    </option>
                  ))}
                </Select>
              </div>

              {(selectedDept !== "ALL" || selectedEntity !== "ALL" || searchInput) && (
                <Button variant="ghost" size="sm" onClick={resetFilters}>
                  Reset
                </Button>
              )}
            </div>
          </div>

          {/* Quick Department Chips */}
          <div className="flex items-center gap-1.5 mt-3 flex-wrap">
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-400 mr-1">
              <Filter className="h-3 w-3" /> Source:
            </span>
            {["ALL", ...departments].map((dept) => {
              const active = selectedDept === dept;
              return (
                <button
                  key={dept}
                  type="button"
                  onClick={() => setSelectedDept(dept)}
                  className={cn(
                    "px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors border",
                    active
                      ? "bg-indigo-600 text-white border-indigo-600 dark:bg-indigo-500 dark:border-indigo-500"
                      : "bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                  )}
                >
                  {dept === "ALL" ? "All Sources" : dept}
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Data Table */}
      <Card className="overflow-hidden">
        {loading ? (
          <div className="p-5 space-y-3">
            {Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} className="h-10 w-full rounded-lg" />
            ))}
          </div>
        ) : error ? (
          <div className="p-8">
            <EmptyState
              icon={<AlertCircle className="h-6 w-6 text-rose-500" />}
              title="Failed to fetch records"
              description={error}
              action={
                <Button onClick={() => void loadRecords(selectedDept)}>Try Again</Button>
              }
            />
          </div>
        ) : pageSlice.length === 0 ? (
          <div className="p-8">
            <EmptyState
              icon={<Database className="h-6 w-6 text-slate-400" />}
              title="No matching records"
              description="Try adjusting your search query, department, or entity type filters."
              action={
                <Button variant="secondary" onClick={resetFilters}>
                  Clear Filters
                </Button>
              }
            />
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 text-slate-500 dark:text-slate-400">
                    <th className="py-3 px-4 font-semibold">Department</th>
                    <th className="py-3 px-3 font-semibold">Record ID</th>
                    <th className="py-3 px-3 font-semibold">Entity / Table</th>
                    <th className="py-3 px-3 font-semibold">Payload Preview</th>
                    <th className="py-3 px-3 font-semibold whitespace-nowrap">Updated</th>
                    <th className="py-3 px-4 font-semibold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  {pageSlice.map((rec, idx) => {
                    const parsed = safeParsePayload(rec.payload_json ?? rec.payload);
                    const preview = getPayloadPreview(parsed);
                    const variant = DEPT_BADGE_VARIANT[rec.source_app] ?? "default";
                    const entityLabel = rec.entity_type || rec.table_name || "Record";
                    return (
                      <tr
                        key={`${rec.source_app}-${rec.record_id}-${idx}`}
                        onClick={() => setActiveRecord(rec)}
                        className="cursor-pointer hover:bg-indigo-50/40 dark:hover:bg-slate-800/50 transition-colors"
                      >
                        <td className="py-2.5 px-4 whitespace-nowrap">
                          <Badge variant={variant}>{rec.source_app}</Badge>
                        </td>
                        <td className="py-2.5 px-3 font-mono font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                          {rec.record_id}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <span className="text-slate-700 dark:text-slate-300 font-medium">
                            {entityLabel}
                          </span>
                          {rec.table_name && rec.entity_type && rec.table_name !== rec.entity_type && (
                            <span className="block text-[10px] font-mono text-slate-400">
                              {rec.table_name}
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 max-w-md">
                          <p className="truncate text-slate-600 dark:text-slate-300">{preview}</p>
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap text-slate-500 dark:text-slate-400">
                          {formatDateTime(rec.updated_at || rec.synced_at)}
                        </td>
                        <td className="py-2.5 px-4 text-right whitespace-nowrap">
                          <Button
                            variant="ghost"
                            size="sm"
                            leftIcon={<Eye className="h-3.5 w-3.5" />}
                            onClick={(e) => {
                              e.stopPropagation();
                              setActiveRecord(rec);
                            }}
                          >
                            Inspect
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination Footer */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/30 text-xs text-slate-500 dark:text-slate-400">
              <span>
                Showing{" "}
                <strong className="text-slate-800 dark:text-slate-200 font-mono">
                  {formatNumber((safePage - 1) * pageSize + 1)}
                </strong>
                –
                <strong className="text-slate-800 dark:text-slate-200 font-mono">
                  {formatNumber(Math.min(safePage * pageSize, filteredRecords.length))}
                </strong>{" "}
                of{" "}
                <strong className="text-slate-800 dark:text-slate-200 font-mono">
                  {formatNumber(filteredRecords.length)}
                </strong>{" "}
                records
              </span>

              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={safePage <= 1}
                  leftIcon={<ChevronLeft className="h-3.5 w-3.5" />}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Prev
                </Button>
                <span className="font-mono px-2 text-slate-700 dark:text-slate-300">
                  Page {safePage} / {totalPages}
                </span>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={safePage >= totalPages}
                  rightIcon={<ChevronRight className="h-3.5 w-3.5" />}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Next
                </Button>
              </div>
            </div>
          </>
        )}
      </Card>

      {/* JSON Payload Inspector Modal */}
      <Modal
        open={Boolean(activeRecord)}
        onClose={() => {
          setActiveRecord(null);
          setCopied(false);
        }}
        size="xl"
        title={
          <div className="flex items-center gap-2 flex-wrap">
            <Code2 className="h-4 w-4 text-indigo-500" />
            <span className="font-mono">{activeRecord?.record_id}</span>
            {activeRecord && (
              <Badge variant={DEPT_BADGE_VARIANT[activeRecord.source_app] ?? "default"}>
                {activeRecord.source_app}
              </Badge>
            )}
          </div>
        }
        description={
          activeRecord
            ? `${activeRecord.entity_type || activeRecord.table_name || "Database Record"} • Updated ${formatDateTime(activeRecord.updated_at || activeRecord.synced_at)}`
            : undefined
        }
        footer={
          <>
            <Button
              variant="secondary"
              size="sm"
              leftIcon={copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
              onClick={() => void handleCopyJson()}
            >
              {copied ? "Copied" : "Copy JSON"}
            </Button>
            <Button variant="primary" size="sm" onClick={() => setActiveRecord(null)}>
              Close
            </Button>
          </>
        }
      >
        {activeRecord && (
          <div className="space-y-4">
            {/* Metadata Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
                <p className="text-[10px] uppercase tracking-wider text-slate-400">Entity Type</p>
                <p className="font-medium text-slate-800 dark:text-slate-200 mt-0.5">
                  {activeRecord.entity_type || "—"}
                </p>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
                <p className="text-[10px] uppercase tracking-wider text-slate-400">Table Name</p>
                <p className="font-mono text-slate-800 dark:text-slate-200 mt-0.5">
                  {activeRecord.table_name || "—"}
                </p>
              </div>
              {activeRecord.content_hash && (
                <div className="sm:col-span-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
                  <p className="text-[10px] uppercase tracking-wider text-slate-400">
                    SHA-256 Content Hash
                  </p>
                  <p className="font-mono text-[11px] text-slate-600 dark:text-slate-300 break-all mt-0.5">
                    {activeRecord.content_hash}
                  </p>
                </div>
              )}
            </div>

            {/* Key-Value Summary */}
            <div>
              <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                Parsed Attributes ({Object.keys(activeParsedPayload).length})
              </h3>
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden max-h-56 overflow-y-auto">
                <table className="w-full text-left text-xs">
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {Object.entries(activeParsedPayload).map(([k, v]) => (
                      <tr key={k} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                        <td className="py-1.5 px-3 font-mono text-[11px] text-slate-500 dark:text-slate-400 w-1/3 align-top">
                          {k}
                        </td>
                        <td className="py-1.5 px-3 text-slate-800 dark:text-slate-200 break-words">
                          {v === null || v === undefined
                            ? "—"
                            : typeof v === "object"
                              ? JSON.stringify(v)
                              : String(v)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Raw JSON */}
            <div>
              <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                Raw JSON Payload
              </h3>
              <pre className="p-4 rounded-xl bg-slate-950 text-slate-100 text-[11px] font-mono overflow-x-auto max-h-72 leading-relaxed border border-slate-800">
                {activePrettyJson}
              </pre>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
