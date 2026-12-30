import type {
  AiDiagnosticsResponse,
  AuthMeResponse,
  AvailableMonthsResponse,
  BackendHealthResponse,
  BasicMessageResponse,
  ChatRequest,
  ChatResponse,
  ChatSessionCreateResponse,
  ChatSessionMessagesResponse,
  ChatSessionReportResponse,
  ChatSessionsResponse,
  ClearDatabaseResponse,
  DashboardSummaryResponse,
  DepartmentsResponse,
  FoodTrackerConfigRequest,
  FoodTrackerStatusResponse,
  ForecastingReportResponse,
  GeminiKeyConfigRequest,
  GeminiKeyConfigResponse,
  HexTorqConfigRequest,
  HexTorqStatusResponse,
  LoginRequest,
  LoginResponse,
  MetricsSummaryResponse,
  MonthlyAuditReportResponse,
  RecordsResponse,
  RefreshSyncResponse,
  SqlImportsResponse,
  SqlUploadResponse,
  SyncHistoryResponse,
  UserCreateRequest,
  UserMutationResponse,
  UsersListResponse,
  UserUpdateRequest,
} from "@/types/api";

export const AUTH_TOKEN_KEY = "campus_auth_token";

export function getApiBase(): string {
  if (typeof window !== "undefined") {
    const path = window.location.pathname;
    if (path.includes("/ai-bot")) {
      return "/ai-bot/api";
    }
  }
  return "/api";
}

export function getHealthUrl(): string {
  if (typeof window !== "undefined" && window.location.pathname.includes("/ai-bot")) {
    return "/ai-bot/health";
  }
  return "/health";
}

export function getAuthToken(): string | null {
  try {
    return localStorage.getItem(AUTH_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setAuthToken(token: string | null): void {
  try {
    if (token) {
      localStorage.setItem(AUTH_TOKEN_KEY, token);
    } else {
      localStorage.removeItem(AUTH_TOKEN_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export class ApiError extends Error {
  status: number;
  errorCode?: string;
  title?: string;
  apiError?: boolean;
  data?: unknown;

  constructor(
    message: string,
    status: number,
    options?: { errorCode?: string; title?: string; apiError?: boolean; data?: unknown }
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.errorCode = options?.errorCode;
    this.title = options?.title;
    this.apiError = options?.apiError;
    this.data = options?.data;
  }
}

interface RequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  query?: Record<string, string | number | boolean | null | undefined>;
  skipAuth?: boolean;
}

function buildUrl(path: string, query?: RequestOptions["query"]): string {
  const base = path.startsWith("http") || path.startsWith("/health") || path.startsWith("/api/")
    ? path
    : `${getApiBase()}${path.startsWith("/") ? path : `/${path}`}`;

  if (!query) return base;
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) {
    if (v !== undefined && v !== null && v !== "") {
      params.set(k, String(v));
    }
  }
  const qs = params.toString();
  return qs ? `${base}?${qs}` : base;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { body, query, skipAuth, headers: customHeaders, ...rest } = options;
  const headers = new Headers(customHeaders);

  if (!skipAuth) {
    const token = getAuthToken();
    if (token && !headers.has("Authorization")) {
      headers.set("Authorization", `Bearer ${token}`);
    }
  }

  let fetchBody: BodyInit | undefined;
  if (body instanceof FormData) {
    fetchBody = body;
  } else if (body !== undefined) {
    if (!headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }
    fetchBody = JSON.stringify(body);
  }

  const res = await fetch(buildUrl(path, query), {
    ...rest,
    headers,
    body: fetchBody,
  });

  const contentType = res.headers.get("content-type") || "";
  const isJson = contentType.includes("application/json");

  if (!res.ok) {
    let payload: Record<string, unknown> | null = null;
    let message = `Request failed (${res.status})`;
    if (isJson) {
      try {
        payload = (await res.json()) as Record<string, unknown>;
        if (typeof payload.detail === "string") {
          message = payload.detail;
        } else if (typeof payload.message === "string") {
          message = payload.message;
        }
      } catch {
        // fallback message
      }
    } else {
      try {
        const text = await res.text();
        if (text) message = text.slice(0, 240);
      } catch {
        // ignore
      }
    }

    throw new ApiError(message, res.status, {
      errorCode: typeof payload?.error_code === "string" ? payload.error_code : undefined,
      title: typeof payload?.title === "string" ? payload.title : undefined,
      apiError: Boolean(payload?.api_error),
      data: payload,
    });
  }

  if (res.status === 204) {
    return undefined as T;
  }

  if (isJson) {
    return (await res.json()) as T;
  }
  return (await res.text()) as unknown as T;
}

export const api = {
  get: <T>(path: string, query?: RequestOptions["query"]) =>
    apiRequest<T>(path, { method: "GET", query }),
  post: <T>(path: string, body?: unknown, query?: RequestOptions["query"]) =>
    apiRequest<T>(path, { method: "POST", body, query }),
  put: <T>(path: string, body?: unknown) =>
    apiRequest<T>(path, { method: "PUT", body }),
  delete: <T>(path: string) =>
    apiRequest<T>(path, { method: "DELETE" }),

  // Health
  health: () => apiRequest<BackendHealthResponse>(getHealthUrl(), { method: "GET", skipAuth: true }),

  // Auth
  login: (payload: LoginRequest) =>
    apiRequest<LoginResponse>("/auth/login", { method: "POST", body: payload, skipAuth: true }),
  me: () => apiRequest<AuthMeResponse>("/auth/me", { method: "GET" }),
  logout: () => apiRequest<BasicMessageResponse>("/auth/logout", { method: "POST" }),

  // Users
  getUsers: () => apiRequest<UsersListResponse>("/users", { method: "GET" }),
  createUser: (payload: UserCreateRequest) =>
    apiRequest<UserMutationResponse>("/users", { method: "POST", body: payload }),
  updateUser: (userId: number, payload: UserUpdateRequest) =>
    apiRequest<UserMutationResponse>(`/users/${userId}`, { method: "PUT", body: payload }),
  deleteUser: (userId: number) =>
    apiRequest<BasicMessageResponse>(`/users/${userId}`, { method: "DELETE" }),

  // Dashboard & Records
  getDashboardSummary: () =>
    apiRequest<DashboardSummaryResponse>("/dashboard/summary", { method: "GET" }),
  getMetrics: () => apiRequest<MetricsSummaryResponse>("/metrics", { method: "GET" }),
  getDepartments: () => apiRequest<DepartmentsResponse>("/departments", { method: "GET" }),
  getRecords: (app?: string) =>
    apiRequest<RecordsResponse>("/records", { method: "GET", query: app ? { app } : undefined }),
  getHistory: (limit = 15) =>
    apiRequest<SyncHistoryResponse>("/history", { method: "GET", query: { limit } }),

  // Chat
  getChatSessions: () =>
    apiRequest<ChatSessionsResponse>("/chat/sessions", { method: "GET" }),
  createChatSession: (title = "New Chat") =>
    apiRequest<ChatSessionCreateResponse>("/chat/sessions", { method: "POST", body: { title } }),
  getSessionMessages: (sessionId: string) =>
    apiRequest<ChatSessionMessagesResponse>(`/chat/sessions/${encodeURIComponent(sessionId)}/messages`, {
      method: "GET",
    }),
  deleteChatSession: (sessionId: string) =>
    apiRequest<{ status: string; deleted: boolean }>(
      `/chat/sessions/${encodeURIComponent(sessionId)}`,
      { method: "DELETE" }
    ),
  getSessionReport: (sessionId: string) =>
    apiRequest<ChatSessionReportResponse>(
      `/chat/sessions/${encodeURIComponent(sessionId)}/report`,
      { method: "GET" }
    ),
  sendChat: (payload: ChatRequest) =>
    apiRequest<ChatResponse>("/chat", { method: "POST", body: payload }),

  // Reports
  getAvailableMonths: () =>
    apiRequest<AvailableMonthsResponse>("/reports/available-months", { method: "GET" }),
  getMonthlyAudit: (month?: string, department?: string) =>
    apiRequest<MonthlyAuditReportResponse>("/reports/monthly-audit", {
      method: "GET",
      query: { month, department },
    }),
  getMonthlyAuditCsvUrl: (month?: string, department?: string) =>
    buildUrl("/reports/monthly-audit/csv", { month, department }),
  getForecasting: (department?: string) =>
    apiRequest<ForecastingReportResponse>("/reports/forecasting", {
      method: "GET",
      query: { department },
    }),

  // Sync & Backups
  refreshSync: () => apiRequest<RefreshSyncResponse>("/refresh", { method: "POST" }),
  getHexTorqStatus: () =>
    apiRequest<HexTorqStatusResponse>("/sync/hextorq-status", { method: "GET" }),
  configureHexTorq: (payload: HexTorqConfigRequest) =>
    apiRequest<{ status: string; configured: boolean; sync_result: unknown }>(
      "/sync/hextorq-config",
      { method: "POST", body: payload }
    ),
  syncHexTorqBackup: (triggerFresh = false, force = false) =>
    apiRequest<Record<string, unknown>>("/sync/hextorq-backup", {
      method: "POST",
      query: { trigger_fresh: triggerFresh, force },
    }),
  getFoodTrackerStatus: () =>
    apiRequest<FoodTrackerStatusResponse>("/sync/food-tracker-status", { method: "GET" }),
  configureFoodTracker: (payload: FoodTrackerConfigRequest) =>
    apiRequest<{ status: string; configured: boolean; sync_result: unknown }>(
      "/sync/food-tracker-config",
      { method: "POST", body: payload }
    ),
  syncFoodTracker: () =>
    apiRequest<Record<string, unknown>>("/sync/food-tracker", { method: "POST" }),

  // SQL Uploads & DB
  uploadSqlBackup: (file: File) => {
    const fd = new FormData();
    fd.append("file", file);
    return apiRequest<SqlUploadResponse>("/upload-sql-backup", { method: "POST", body: fd });
  },
  importAllDumps: () =>
    apiRequest<Record<string, unknown>>("/import-all-dumps", { method: "POST" }),
  getImports: (limit = 20) =>
    apiRequest<SqlImportsResponse>("/imports", { method: "GET", query: { limit } }),
  clearDatabase: () =>
    apiRequest<ClearDatabaseResponse>("/database/clear", { method: "POST" }),

  // AI Diagnostics & Config
  getAiDiagnostics: () =>
    apiRequest<AiDiagnosticsResponse>("/diagnostics/ai", { method: "GET" }),
  updateGeminiKey: (payload: GeminiKeyConfigRequest) =>
    apiRequest<GeminiKeyConfigResponse>("/config/gemini-key", { method: "POST", body: payload }),
};
