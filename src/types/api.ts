// Shared TypeScript contracts matching AI-Bot-BE/routers/api.py and main.py

export type PermissionKey =
  | "dashboard"
  | "chatbot"
  | "reports"
  | "upload_sql"
  | "user_control"
  | "clear_db";

export type UserRole = "admin" | "manager" | "member" | "viewer" | string;

export interface User {
  id: number;
  username: string;
  full_name: string;
  email?: string;
  role: UserRole;
  department?: string;
  permissions: PermissionKey[] | string[];
  is_active?: number | boolean;
  created_at?: string;
  last_login?: string | null;
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  status: string;
  token: string;
  user: User;
}

export interface AuthMeResponse {
  status: string;
  user: User;
}

export interface UsersListResponse {
  status: string;
  users: User[];
}

export interface UserCreateRequest {
  username: string;
  password: string;
  full_name: string;
  email?: string;
  role?: UserRole;
  department?: string;
  permissions?: string[];
}

export interface UserUpdateRequest {
  full_name?: string;
  email?: string;
  role?: UserRole;
  department?: string;
  permissions?: string[];
  is_active?: number;
  password?: string;
}

export interface UserMutationResponse {
  status: string;
  user: User;
}

export interface BasicMessageResponse {
  status: string;
  message: string;
}

// ============================================================================
// CHAT & SESSIONS
// ============================================================================

export interface ChatSession {
  id: string;
  title: string;
  user_id?: number | null;
  created_at?: string;
  updated_at?: string;
  message_count?: number;
}

export interface ChatMessage {
  id?: number | string;
  session_id?: string;
  role: "user" | "assistant" | "system";
  content: string;
  model?: string | null;
  grounded_count?: number;
  created_at?: string;
}

export interface ChatRequest {
  message: string;
  history?: Array<{ role: string; content: string }>;
  session_id?: string | null;
}

export interface ChatResponse {
  answer: string;
  model: string;
  grounded_records_count: number;
  session_id?: string | null;
}

export interface ChatSessionsResponse {
  status: string;
  sessions: ChatSession[];
}

export interface ChatSessionCreateResponse {
  status: string;
  session: ChatSession;
}

export interface ChatSessionMessagesResponse {
  status: string;
  session: ChatSession;
  messages: ChatMessage[];
}

export interface ChatSessionReportResponse {
  status: string;
  session: ChatSession;
  metadata: {
    session_id: string;
    title: string;
    generated_at: string;
    generated_by: string;
    role: string;
    total_turns: number;
    user_queries_count: number;
    assistant_responses_count: number;
    topics: string[];
    grounded_records_examined: number;
  };
  messages: ChatMessage[];
}

// ============================================================================
// DASHBOARD, METRICS, RECORDS & HISTORY
// ============================================================================

export interface DepartmentChartConfig {
  labels: string[];
  values: number[];
  colors: string[];
  unit: string;
  summary: string;
}

export interface DashboardSummaryResponse {
  status: string;
  system: {
    total_records: number;
    last_synced_at: string | null;
    departments_count: number;
    departments: Record<string, number>;
    users_count: number;
    sessions_count: number;
    messages_count: number;
  };
  cctv: {
    total_records: number;
    cameras: number;
    nvrs: number;
    biometrics: number;
    switches: number;
    tickets: number;
    open_tickets: number;
    resolved_tickets: number;
    status: string;
    chart: DepartmentChartConfig;
  };
  food: {
    total_records: number;
    menu_items: number;
    inventory_stock: number;
    purchase_requests: number;
    material_requests: number;
    vendors: number;
    status: string;
    chart: DepartmentChartConfig;
  };
  transport: {
    total_records: number;
    buses: number;
    fuel_logs: number;
    renewals: number;
    drivers: number;
    avg_capacity: number;
    status: string;
    chart: DepartmentChartConfig;
  };
}

export interface MetricsSummaryResponse {
  total_records: number;
  last_synced_at: string | null;
  app_breakdown: Record<string, number>;
  [key: string]: unknown;
}

export interface DepartmentsResponse {
  total_records: number;
  departments: Record<string, number>;
}

export interface SoftwareRecord {
  id?: number | string;
  source_app: string;
  record_id: string;
  entity_type?: string;
  table_name?: string;
  payload: Record<string, unknown> | string;
  content_hash?: string;
  updated_at?: string;
  synced_at?: string;
  [key: string]: unknown;
}

export interface RecordsResponse {
  total: number;
  records: SoftwareRecord[];
}

export interface SyncHistoryItem {
  id?: number;
  source_app?: string;
  synced_at?: string;
  status?: string;
  inserted?: number;
  updated?: number;
  skipped?: number;
  fetched?: number;
  details?: string | Record<string, unknown>;
  [key: string]: unknown;
}

export interface SyncHistoryResponse {
  total: number;
  history: SyncHistoryItem[];
}

// ============================================================================
// SYNC, BACKUPS & SQL IMPORTS
// ============================================================================

export interface SyncTotals {
  fetched: number;
  inserted: number;
  updated: number;
  skipped: number;
}

export interface RefreshSyncResponse {
  status: string;
  synced_at: string;
  totals: SyncTotals;
  per_software: Record<string, SyncTotals & { status?: string; error?: string }>;
  failed_apps: Array<string | { app?: string; error?: string }>;
  hextorq_backup?: Record<string, unknown> | null;
  db_metrics: MetricsSummaryResponse;
}

export interface HexTorqConfigRequest {
  api_url?: string;
  email: string;
  password: string;
  target_databases?: string;
  daily_sync_hour?: number;
  daily_sync_minute?: number;
  sync_now?: boolean;
}

export interface HexTorqStatusResponse {
  status: string;
  configured: boolean;
  overview: Record<string, unknown>;
}

export interface FoodTrackerConfigRequest {
  api_url?: string;
  username?: string;
  password?: string;
  token?: string;
  sync_now?: boolean;
}

export interface FoodTrackerStatusResponse {
  status: string;
  configured: boolean;
  table_counts: Record<string, number>;
}

export interface SqlUploadResponse {
  status: string;
  message: string;
  filename: string;
  department: string;
  discovered: number;
  inserted: number;
  updated: number;
  skipped: number;
  rejected?: number;
  failed?: number;
  target_db?: string | null;
  file_sha256?: string | null;
  totals: SyncTotals;
  per_software: Record<string, SyncTotals>;
  db_metrics: MetricsSummaryResponse;
}

export interface SqlImportHistoryItem {
  id?: number;
  filename?: string;
  department?: string;
  status?: string;
  discovered?: number;
  inserted?: number;
  updated?: number;
  skipped?: number;
  rejected?: number;
  failed?: number;
  file_sha256?: string;
  imported_at?: string;
  created_at?: string;
  [key: string]: unknown;
}

export interface SqlImportsResponse {
  status: string;
  imports: SqlImportHistoryItem[];
}

export interface ClearDatabaseResponse {
  status: string;
  message: string;
  metrics: MetricsSummaryResponse;
}

// ============================================================================
// REPORTS & FORECASTING
// ============================================================================

export interface AvailableMonthsResponse {
  status: string;
  months: string[];
}

export type MonthlyAuditReportResponse = Record<string, unknown>;
export type ForecastingReportResponse = Record<string, unknown>;

// ============================================================================
// AI DIAGNOSTICS & HEALTH
// ============================================================================

export interface AiDiagnosticsResponse {
  api_working?: boolean;
  api_key_configured?: boolean;
  key_masked?: string;
  key_env_var?: string;
  configured_model?: string;
  candidate_models?: string[];
  sdk_installed?: boolean;
  sdk_version?: string;
  error_code?: string;
  rest_api_connectivity?: {
    success?: boolean;
    model_used?: string;
    status_code?: number;
    latency_ms?: number;
    error?: string;
    response_preview?: string;
  };
  [key: string]: unknown;
}

export interface GeminiKeyConfigRequest {
  api_key: string;
  model?: string;
}

export interface GeminiKeyConfigResponse {
  status: string;
  diagnostics: AiDiagnosticsResponse;
}

export interface BackendHealthResponse {
  status: string;
  service: string;
  architecture: string;
  port: number;
  database: {
    engine: string;
    connected: boolean;
    name: string;
    host: string;
    port: number | null;
  };
  modules: Record<string, string>;
  timestamp: string;
}

// ============================================================================
// APP NAVIGATION
// ============================================================================

export type AppRoute =
  | "dashboard"
  | "chat"
  | "records"
  | "sync"
  | "users"
  | "diagnostics";
