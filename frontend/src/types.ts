export type UserRole = "STUDENT" | "TECHNICIAN";
export type ResourceCategory = "COMPUTE" | "EQUIPMENT";
export type ResourceStatus = "AVAILABLE" | "IN_USE" | "MAINTENANCE";
export type ReservationStatus = "RESERVED" | "ACTIVE" | "COMPLETED" | "CANCELLED" | "INTERRUPTED";
export type SessionStatus = "PENDING" | "RUNNING" | "STOPPED" | "FAULT_INTERRUPTED";

export interface User {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  hourQuota: number;
  blocked: boolean;
}

export interface Resource {
  id: string;
  name: string;
  category: ResourceCategory;
  hardwareType: string;
  specs: string;
  status: ResourceStatus;
  lockerDoorId: number | null;
}

export interface SoftwareImage {
  id: string;
  name: string;
  version: string;
  osBase: string;
  dockerRef: string;
  active: boolean;
}

export interface Reservation {
  id: string;
  studentId: string;
  studentName: string;
  resource: Resource;
  image: SoftwareImage | null;
  startAt: string;
  endAt: string;
  frozenHours: number;
  status: ReservationStatus;
}

export interface ComputeSession {
  id: string;
  reservation: Reservation;
  containerId: string | null;
  sshHost: string | null;
  sshUsername: string | null;
  sshPassword: string | null;
  webUrl: string | null;
  overheatSince: string | null;
  status: SessionStatus;
  errorLog: string | null;
  startedAt: string | null;
  endedAt: string | null;
}

export interface TelemetryLog {
  id: string;
  cpuPct: number;
  gpuMemMb: number;
  gpuMemLimitMb: number;
  tempC: number;
  crashed: boolean;
  recordedAt: string;
}

export interface EquipmentLoan {
  id: string;
  reservation: Reservation;
  qrToken: string;
  doorUnlocked: boolean;
  checkoutAt: string | null;
  dueAt: string;
  returnedAt: string | null;
  penaltyApplied: boolean;
  penaltyHours: number;
}

export interface ResourceHealth {
  resource: Resource;
  latestTelemetry: TelemetryLog | null;
}

export interface QuotaTransaction {
  id: string;
  deltaHours: number;
  reason: string;
  note: string;
  createdAt: string;
}
