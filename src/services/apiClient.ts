import {
  ActivityLog,
  AuthSession,
  LeaveApplication,
  PublicUser,
  ReportPeriod,
  RetentionPolicy,
  UserRole,
  VisitorRecord,
  VisitorReport,
} from '../types';
import { VisitorFormInput } from '../security/validation';

/**
 * REST API Integration Client
 *
 * Demonstrates how the mobile app communicates with the Express + SQLite backend
 * (`backend/server.js`) using:
 * - Bearer session tokens in the `Authorization` header
 * - Structured query parameters (never string-concatenated SQL on the server)
 * - Explicit HTTP 401/403 handling for expired sessions and RBAC violations
 *
 * Set `API_CONFIG.useRemoteBackend = true` and update `baseUrl` when pointing
 * to a running instance of `backend/server.js`.
 */
export const API_CONFIG = {
  useRemoteBackend: false,
  baseUrl: 'http://localhost:4000/api',
  timeoutMs: 8000,
};

export class ApiHttpError extends Error {
  public readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiHttpError';
    this.status = status;
  }
}

async function request<T>(
  path: string,
  options: {
    method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
    token?: string;
    body?: unknown;
  } = {}
): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), API_CONFIG.timeoutMs);

  try {
    const response = await fetch(`${API_CONFIG.baseUrl}${path}`, {
      method: options.method ?? 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
      },
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
    });

    const data = (await response.json().catch(() => ({}))) as { error?: string } & T;
    if (!response.ok) {
      throw new ApiHttpError(response.status, data.error ?? `Request failed (${response.status})`);
    }
    return data;
  } finally {
    clearTimeout(timer);
  }
}

export const remoteApi = {
  login: (username: string, password: string) =>
    request<AuthSession>('/auth/login', {
      method: 'POST',
      body: { username, password },
    }),

  logout: (token: string) =>
    request<{ ok: boolean }>('/auth/logout', { method: 'POST', token }),

  getVisitors: (token: string, params?: { search?: string; date?: string; status?: string }) => {
    const query = new URLSearchParams();
    if (params?.search) query.set('search', params.search);
    if (params?.date) query.set('date', params.date);
    if (params?.status) query.set('status', params.status);
    const qs = query.toString();
    return request<VisitorRecord[]>(`/visitors${qs ? `?${qs}` : ''}`, { token });
  },

  registerVisitor: (
    token: string,
    payload: VisitorFormInput & { requireApproval?: boolean; checkInMethod?: 'MANUAL' | 'QR_CODE' }
  ) =>
    request<VisitorRecord>('/visitors', {
      method: 'POST',
      token,
      body: payload,
    }),

  checkOutVisitor: (token: string, visitorId: string, method: 'MANUAL' | 'QR_CODE' = 'MANUAL') =>
    request<VisitorRecord>(`/visitors/${encodeURIComponent(visitorId)}/checkout`, {
      method: 'POST',
      token,
      body: { method },
    }),

  scanQrCheckInOut: (token: string, qrPayload: string) =>
    request<{ visitor: VisitorRecord; action: 'CHECKED_IN' | 'CHECKED_OUT' }>('/visitors/qr-scan', {
      method: 'POST',
      token,
      body: { qrPayload },
    }),

  editVisitor: (
    token: string,
    visitorId: string,
    updates: Partial<VisitorFormInput> & { reason: string }
  ) =>
    request<VisitorRecord>(`/visitors/${encodeURIComponent(visitorId)}`, {
      method: 'PATCH',
      token,
      body: updates,
    }),

  decideVisitorApproval: (token: string, visitorId: string, decision: 'APPROVED' | 'REJECTED') =>
    request<VisitorRecord>(`/visitors/${encodeURIComponent(visitorId)}/approval`, {
      method: 'POST',
      token,
      body: { decision },
    }),

  getLeaveApplications: (token: string) =>
    request<LeaveApplication[]>('/leaves', { token }),

  decideLeave: (token: string, leaveId: string, decision: 'APPROVED' | 'REJECTED') =>
    request<LeaveApplication>(`/leaves/${encodeURIComponent(leaveId)}/decision`, {
      method: 'POST',
      token,
      body: { decision },
    }),

  getReport: (token: string, period: ReportPeriod) =>
    request<VisitorReport>(`/reports?period=${encodeURIComponent(period)}`, { token }),

  getActivityLogs: (token: string) =>
    request<ActivityLog[]>('/audit-logs', { token }),

  getStaffUsers: (token: string) =>
    request<PublicUser[]>('/staff', { token }),

  createStaffUser: (
    token: string,
    payload: {
      username: string;
      fullName: string;
      email: string;
      department: string;
      role: UserRole;
      password: string;
    }
  ) => request<PublicUser>('/staff', { method: 'POST', token, body: payload }),

  runRetentionArchive: (token: string, retentionDays: number) =>
    request<{ archivedCount: number; policy: RetentionPolicy }>('/retention/archive', {
      method: 'POST',
      token,
      body: { retentionDays },
    }),
};
