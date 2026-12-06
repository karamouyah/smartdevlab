import type {
  ComputeSession,
  EquipmentLoan,
  QuotaTransaction,
  Reservation,
  Resource,
  ResourceCategory,
  ResourceHealth,
  SoftwareImage,
  TelemetryLog,
  User,
} from "./types";

const TOKEN_KEY = "sdl_token";
const API_BASE = `${(import.meta.env.VITE_API_URL ?? "").replace(/\/$/, "")}/api/v1`;

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string | null): void {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) {
    throw new Error(data?.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  login: (email: string, password: string) =>
    request<{ token: string; user: User }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  register: (fullName: string, email: string, password: string) =>
    request<{ token: string; user: User }>("/auth/register", {
      method: "POST",
      body: JSON.stringify({ fullName, email, password }),
    }),
  me: () => request<User>("/users/me"),
  myQuotaHistory: () => request<QuotaTransaction[]>("/users/me/quotas"),

  listResources: (category?: ResourceCategory) =>
    request<Resource[]>(category ? `/resources?category=${category}` : "/resources"),
  listImages: (includeInactive = false) =>
    request<SoftwareImage[]>(`/images?includeInactive=${includeInactive}`),

  reserveCompute: (resourceId: string, imageId: string, startAt: string, endAt: string) =>
    request<ComputeSession>("/reservations/compute", {
      method: "POST",
      body: JSON.stringify({ resourceId, imageId, startAt, endAt }),
    }),
  reserveEquipment: (resourceId: string, startAt: string, endAt: string) =>
    request<EquipmentLoan>("/reservations/equipment", {
      method: "POST",
      body: JSON.stringify({ resourceId, startAt, endAt }),
    }),
  cancelReservation: (id: string) =>
    request<Reservation>(`/reservations/${id}/cancel`, { method: "POST" }),

  mySessions: () => request<ComputeSession[]>("/sessions/my"),
  deployNow: (reservationId: string) =>
    request<ComputeSession>(`/sessions/deploy/${reservationId}`, { method: "POST" }),
  completeSession: (sessionId: string) =>
    request<ComputeSession>(`/sessions/${sessionId}/complete`, { method: "POST" }),
  myLoans: () => request<EquipmentLoan[]>("/loans/my"),

  ingestTelemetry: (payload: {
    sessionId: string;
    cpuPct: number;
    gpuMemMb: number;
    gpuMemLimitMb: number;
    tempC: number;
    crashed: boolean;
    timestamp?: string;
  }) =>
    request<{ session: ComputeSession; log: TelemetryLog; interrupted: boolean; reason: string | null }>(
      "/telemetry/ingest",
      { method: "POST", body: JSON.stringify(payload) }
    ),

  lockerScanQr: (qrToken: string) =>
    request<EquipmentLoan>("/locker/scan-qr", { method: "POST", body: JSON.stringify({ qrToken }) }),
  lockerCloseDoor: (qrToken: string) =>
    request<EquipmentLoan>("/locker/close-door", { method: "POST", body: JSON.stringify({ qrToken }) }),
  lockerReturn: (qrToken: string) =>
    request<EquipmentLoan>("/locker/return", { method: "POST", body: JSON.stringify({ qrToken }) }),
  lockerLoans: () => request<EquipmentLoan[]>("/locker/loans"),
  lockerCheckOverdue: () => request<{ penalizedLoans: number }>("/locker/check-overdue", { method: "POST" }),

  adminHealth: () => request<ResourceHealth[]>("/admin/health"),
  adminIsolateNode: (id: string, isolated: boolean) =>
    request<Resource>(`/admin/nodes/${id}/isolate`, {
      method: "PATCH",
      body: JSON.stringify({ isolated }),
    }),
  adminStudents: () => request<User[]>("/admin/students"),
  adminGrantBonus: (studentId: string, hours: number, note: string) =>
    request<User>("/admin/quotas/bonus", {
      method: "POST",
      body: JSON.stringify({ studentId, hours, note }),
    }),
  adminCreateImage: (payload: { name: string; version: string; osBase: string; dockerRef: string }) =>
    request<SoftwareImage>("/admin/images", { method: "POST", body: JSON.stringify(payload) }),
  adminToggleImage: (id: string, active: boolean) =>
    request<SoftwareImage>(`/admin/images/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ active }),
    }),
};
