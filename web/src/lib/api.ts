import type { BriefSection, BriefTag } from "../content/brief.js";

export type Role = "admin" | "user";
export type AuthUser = {
  id: string;
  email: string;
  displayName: string;
  role: Role;
};

export type AdminUser = {
  id: string;
  email: string;
  displayName: string;
  status: "active" | "disabled";
  createdAt: string;
  lastLoginAt: string | null;
};

export type UserList = {
  users: AdminUser[];
  total: number;
  page: number;
  pageSize: number;
};

export type Country = {
  id: string;
  code: string;
  name: string;
  sortOrder: number;
};

export type ReportStatus = "draft" | "published";

export type ReportSummary = {
  id: string;
  label: string;
  dateRange: string;
  headline: string;
  summary: string;
  tags: BriefTag[];
  points: number;
  status: ReportStatus;
  publishedAt: string | null;
};

export type AdminReportSummary = ReportSummary & { updatedAt: string };

export type ReportDetail = {
  id: string;
  issueLabel: string;
  dateRange: string;
  headline: string;
  summary: string;
  deck: string;
  tags: BriefTag[];
  points: number;
  status: ReportStatus;
  sections: BriefSection[];
  publishedAt: string | null;
};

export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...init,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });

  if (response.status === 204) {
    return undefined as T;
  }

  const payload = (await response.json().catch(() => null)) as
    | { error?: string }
    | null;

  if (!response.ok) {
    throw new ApiError(payload?.error ?? "请求失败，请稍后再试", response.status);
  }

  return payload as T;
}

export const authApi = {
  register: (input: { email: string; password: string; displayName: string }) =>
    api<{ user: AuthUser }>("/api/auth/register", {
      method: "POST",
      body: JSON.stringify(input),
    }),

  login: (input: { email: string; password: string }) =>
    api<{ user: AuthUser }>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify(input),
    }),

  logout: () => api<void>("/api/auth/logout", { method: "POST" }),

  me: () => api<{ user: AuthUser }>("/api/auth/me"),
};

export const countriesApi = {
  list: () => api<{ countries: Country[] }>("/api/countries"),
  get: (code: string) =>
    api<{ country: Country }>(`/api/countries/${encodeURIComponent(code)}`),
};

export const reportsApi = {
  list: (code: string) =>
    api<{ reports: ReportSummary[] }>(
      `/api/countries/${encodeURIComponent(code)}/reports`,
    ),
  get: (code: string, issue: string) =>
    api<{ report: ReportDetail }>(
      `/api/countries/${encodeURIComponent(code)}/reports/${encodeURIComponent(issue)}`,
    ),
};

export const adminApi = {
  listUsers: (params: { q?: string; page?: number } = {}) => {
    const search = new URLSearchParams();
    if (params.q) search.set("q", params.q);
    if (params.page) search.set("page", String(params.page));
    const query = search.toString();
    return api<UserList>(`/api/admin/users${query ? `?${query}` : ""}`);
  },

  updateStatus: (id: string, status: "active" | "disabled") =>
    api<{ user: AdminUser }>(`/api/admin/users/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),

  resetPassword: (id: string, password: string) =>
    api<{ ok: true }>(`/api/admin/users/${id}/reset-password`, {
      method: "POST",
      body: JSON.stringify({ password }),
    }),

  deleteUser: (id: string) =>
    api<void>(`/api/admin/users/${id}`, { method: "DELETE" }),

  addCountry: (input: { code: string; name: string }) =>
    api<{ country: Country }>("/api/admin/countries", {
      method: "POST",
      body: JSON.stringify(input),
    }),

  saveReport: (code: string, document: unknown) =>
    api<{ report: { id: string; issueLabel: string; headline: string; status: ReportStatus } }>(
      `/api/admin/countries/${encodeURIComponent(code)}/reports`,
      { method: "POST", body: JSON.stringify(document) },
    ),

  listReports: (code: string) =>
    api<{ reports: AdminReportSummary[] }>(
      `/api/admin/countries/${encodeURIComponent(code)}/reports`,
    ),

  setReportStatus: (code: string, issue: string, status: ReportStatus) =>
    api<{ report: { id: string; issueLabel: string; status: ReportStatus } }>(
      `/api/admin/countries/${encodeURIComponent(code)}/reports/${encodeURIComponent(issue)}`,
      { method: "PATCH", body: JSON.stringify({ status }) },
    ),

  deleteReport: (code: string, issue: string) =>
    api<void>(
      `/api/admin/countries/${encodeURIComponent(code)}/reports/${encodeURIComponent(issue)}`,
      { method: "DELETE" },
    ),
};
