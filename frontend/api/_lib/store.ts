import crypto from "node:crypto";
import { neon, type NeonQueryFunction } from "@neondatabase/serverless";
import { hashPassword } from "./auth.js";

export type UserRole = "STUDENT" | "TECHNICIAN";
export type ResourceCategory = "COMPUTE" | "EQUIPMENT";
export type ResourceStatus = "AVAILABLE" | "IN_USE" | "MAINTENANCE";
export type ReservationStatus = "RESERVED" | "ACTIVE" | "COMPLETED" | "CANCELLED" | "INTERRUPTED";
export type SessionStatus = "PENDING" | "RUNNING" | "STOPPED" | "FAULT_INTERRUPTED";

export interface UserEntity {
  id: string;
  fullName: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  hourQuota: number;
  blocked: boolean;
  createdAt: string;
}

export interface ImageEntity {
  id: string;
  name: string;
  version: string;
  osBase: string;
  dockerRef: string;
  active: boolean;
}

export interface ResourceEntity {
  id: string;
  name: string;
  category: ResourceCategory;
  hardwareType: string;
  specs: string;
  status: ResourceStatus;
  lockerDoorId: number | null;
}

export interface ReservationEntity {
  id: string;
  studentId: string;
  resourceId: string;
  imageId: string | null;
  startAt: string;
  endAt: string;
  frozenHours: number;
  status: ReservationStatus;
}

export interface SessionEntity {
  id: string;
  reservationId: string;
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

export interface TelemetryEntity {
  id: string;
  sessionId: string;
  cpuPct: number;
  gpuMemMb: number;
  gpuMemLimitMb: number;
  tempC: number;
  crashed: boolean;
  recordedAt: string;
}

export interface LoanEntity {
  id: string;
  reservationId: string;
  qrToken: string;
  doorUnlocked: boolean;
  checkoutAt: string | null;
  dueAt: string;
  returnedAt: string | null;
  penaltyApplied: boolean;
  penaltyHours: number;
}

export interface QuotaTxEntity {
  id: string;
  userId: string;
  deltaHours: number;
  reason: string;
  note: string;
  createdAt: string;
}

export interface DataSnapshot {
  users: UserEntity[];
  images: ImageEntity[];
  resources: ResourceEntity[];
  reservations: ReservationEntity[];
  sessions: SessionEntity[];
  telemetry: TelemetryEntity[];
  loans: LoanEntity[];
  quotas: QuotaTxEntity[];
}

function createSeedSnapshot(): DataSnapshot {
  const now = Date.now();
  const iso = (offsetMs: number) => new Date(now + offsetMs).toISOString();
  const min = 60_000;
  const hr = 3_600_000;

  const stuPass = hashPassword("student123");
  const admPass = hashPassword("admin123");

  const amineId = "11111111-1111-4111-8111-111111111101";
  const saraId = "11111111-1111-4111-8111-111111111102";
  const youssefId = "11111111-1111-4111-8111-111111111103";
  const nadiaId = "11111111-1111-4111-8111-111111111104";
  const adminId = "11111111-1111-4111-8111-111111111105";

  const users: UserEntity[] = [
    { id: amineId, fullName: "Amine Benali", email: "student@smartdevlab.edu", passwordHash: stuPass, role: "STUDENT", hourQuota: 22.0, blocked: false, createdAt: iso(-7 * 24 * hr) },
    { id: saraId, fullName: "Sara Idrissi (PFE)", email: "pfe@smartdevlab.edu", passwordHash: stuPass, role: "STUDENT", hourQuota: 38.0, blocked: false, createdAt: iso(-7 * 24 * hr) },
    { id: youssefId, fullName: "Youssef El Amrani", email: "youssef@smartdevlab.edu", passwordHash: stuPass, role: "STUDENT", hourQuota: 14.5, blocked: false, createdAt: iso(-7 * 24 * hr) },
    { id: nadiaId, fullName: "Nadia Tazi", email: "nadia@smartdevlab.edu", passwordHash: stuPass, role: "STUDENT", hourQuota: 8.0, blocked: true, createdAt: iso(-7 * 24 * hr) },
    { id: adminId, fullName: "Karim Technician", email: "admin@smartdevlab.edu", passwordHash: admPass, role: "TECHNICIAN", hourQuota: 0.0, blocked: false, createdAt: iso(-7 * 24 * hr) },
  ];

  const imgPytorch = "22222222-2222-4222-8222-222222222201";
  const imgRos2 = "22222222-2222-4222-8222-222222222202";
  const imgEmb = "22222222-2222-4222-8222-222222222203";
  const imgTf = "22222222-2222-4222-8222-222222222204";
  const imgLegacy = "22222222-2222-4222-8222-222222222205";

  const images: ImageEntity[] = [
    { id: imgPytorch, name: "PyTorch AI Lab", version: "2.4-cuda12", osBase: "Ubuntu 22.04 LTS", dockerRef: "smartdevlab/pytorch:2.4-cu12", active: true },
    { id: imgRos2, name: "ROS 2 Robotics", version: "Jazzy", osBase: "Ubuntu 24.04 LTS", dockerRef: "smartdevlab/ros2:jazzy", active: true },
    { id: imgEmb, name: "Embedded Linux SDK", version: "6.6-rt", osBase: "Debian 12 ARM64", dockerRef: "smartdevlab/embedded-linux:6.6", active: true },
    { id: imgTf, name: "TensorFlow Studio", version: "2.18-gpu", osBase: "Ubuntu 22.04 LTS", dockerRef: "smartdevlab/tensorflow:2.18-gpu", active: true },
    { id: imgLegacy, name: "Legacy CUDA 11 Lab", version: "11.8", osBase: "Ubuntu 20.04 LTS", dockerRef: "smartdevlab/cuda:11.8", active: false },
  ];

  const resGpuA100 = "33333333-3333-4333-8333-333333333301";
  const resGpuL40s = "33333333-3333-4333-8333-333333333302";
  const resGpuRtx = "33333333-3333-4333-8333-333333333303";
  const resJetson = "33333333-3333-4333-8333-333333333304";
  const resRpi = "33333333-3333-4333-8333-333333333305";
  const resKit1 = "33333333-3333-4333-8333-333333333306";
  const resKit2 = "33333333-3333-4333-8333-333333333307";
  const resVr1 = "33333333-3333-4333-8333-333333333308";
  const resVr2 = "33333333-3333-4333-8333-333333333309";
  const resVive = "33333333-3333-4333-8333-333333333310";

  const resources: ResourceEntity[] = [
    { id: resGpuA100, name: "GPU-Node-A100-01", category: "COMPUTE", hardwareType: "GPU Server", specs: "2x NVIDIA A100 80GB • 64 vCPU • 256GB RAM", status: "AVAILABLE", lockerDoorId: null },
    { id: resGpuL40s, name: "GPU-Node-L40S-02", category: "COMPUTE", hardwareType: "GPU Server", specs: "1x NVIDIA L40S 48GB • 32 vCPU • 128GB RAM", status: "AVAILABLE", lockerDoorId: null },
    { id: resGpuRtx, name: "GPU-Node-RTX4090-03", category: "COMPUTE", hardwareType: "GPU Server", specs: "2x NVIDIA RTX 4090 24GB • 32 vCPU • 128GB RAM", status: "MAINTENANCE", lockerDoorId: null },
    { id: resJetson, name: "IoT-Cluster-Jetson-01", category: "COMPUTE", hardwareType: "IoT Testbed", specs: "4x Jetson Orin Nano + 4x Raspberry Pi 5", status: "IN_USE", lockerDoorId: null },
    { id: resRpi, name: "IoT-Cluster-RPi5-02", category: "COMPUTE", hardwareType: "IoT Testbed", specs: "8x Raspberry Pi 5 8GB + PoE Managed Switch", status: "AVAILABLE", lockerDoorId: null },
    { id: resKit1, name: "IoT-Sensor-Kit-01", category: "EQUIPMENT", hardwareType: "IoT Sensor Kit", specs: "ESP32 + LoRaWAN + LiDAR + Env Sensors", status: "AVAILABLE", lockerDoorId: 201 },
    { id: resKit2, name: "IoT-Sensor-Kit-02", category: "EQUIPMENT", hardwareType: "IoT Sensor Kit", specs: "STM32 + Zigbee + IMU + Camera Module", status: "AVAILABLE", lockerDoorId: 202 },
    { id: resVr1, name: "VR-Headset-Quest3-01", category: "EQUIPMENT", hardwareType: "VR Headset", specs: "Meta Quest 3 + PCVR Link Cable", status: "AVAILABLE", lockerDoorId: 101 },
    { id: resVr2, name: "VR-Headset-Quest3-02", category: "EQUIPMENT", hardwareType: "VR Headset", specs: "Meta Quest 3 + Touch Controllers", status: "IN_USE", lockerDoorId: 102 },
    { id: resVive, name: "VR-Headset-Vive-02", category: "EQUIPMENT", hardwareType: "VR Headset", specs: "HTC Vive Pro 2 Full Kit + Base Stations", status: "IN_USE", lockerDoorId: 103 },
  ];

  const rActive = "44444444-4444-4444-8444-444444444401";
  const rPending = "44444444-4444-4444-8444-444444444402";
  const rFault = "44444444-4444-4444-8444-444444444403";
  const rDone = "44444444-4444-4444-8444-444444444404";
  const rPickup = "44444444-4444-4444-8444-444444444405";
  const rLoanActive = "44444444-4444-4444-8444-444444444406";
  const rLoanOverdue = "44444444-4444-4444-8444-444444444407";
  const rLoanRet = "44444444-4444-4444-8444-444444444408";

  const reservations: ReservationEntity[] = [
    { id: rActive, studentId: amineId, resourceId: resJetson, imageId: imgRos2, startAt: iso(-35 * min), endAt: iso(85 * min), frozenHours: 2.0, status: "ACTIVE" },
    { id: rPending, studentId: amineId, resourceId: resRpi, imageId: imgEmb, startAt: iso(30 * min), endAt: iso(150 * min), frozenHours: 2.0, status: "RESERVED" },
    { id: rFault, studentId: amineId, resourceId: resGpuA100, imageId: imgPytorch, startAt: iso(-28 * hr), endAt: iso(-26 * hr), frozenHours: 2.0, status: "INTERRUPTED" },
    { id: rDone, studentId: saraId, resourceId: resGpuL40s, imageId: imgTf, startAt: iso(-20 * hr), endAt: iso(-18 * hr), frozenHours: 2.0, status: "COMPLETED" },
    { id: rPickup, studentId: amineId, resourceId: resVr1, imageId: null, startAt: iso(10 * min), endAt: iso(6 * hr), frozenHours: 0.0, status: "RESERVED" },
    { id: rLoanActive, studentId: youssefId, resourceId: resVr2, imageId: null, startAt: iso(-1 * hr), endAt: iso(4 * hr), frozenHours: 0.0, status: "ACTIVE" },
    { id: rLoanOverdue, studentId: nadiaId, resourceId: resVive, imageId: null, startAt: iso(-8 * hr), endAt: iso(-2 * hr), frozenHours: 0.0, status: "ACTIVE" },
    { id: rLoanRet, studentId: amineId, resourceId: resKit1, imageId: null, startAt: iso(-48 * hr), endAt: iso(-42 * hr), frozenHours: 0.0, status: "COMPLETED" },
  ];

  const sActive = "55555555-5555-4555-8555-555555555501";
  const sPending = "55555555-5555-4555-8555-555555555502";
  const sFault = "55555555-5555-4555-8555-555555555503";
  const sDone = "55555555-5555-4555-8555-555555555504";

  const sessions: SessionEntity[] = [
    {
      id: sActive,
      reservationId: rActive,
      containerId: "sdl-iot-testbed-7f3a9c12",
      sshHost: "iot-cluster-jetson-01.lab.smartdevlab.edu",
      sshUsername: "stu_7f3a9",
      sshPassword: "LabRos2#2026",
      webUrl: "https://ide.smartdevlab.edu/sessions/7f3a9c12",
      overheatSince: null,
      status: "RUNNING",
      errorLog: null,
      startedAt: iso(-35 * min),
      endedAt: null,
    },
    {
      id: sPending,
      reservationId: rPending,
      containerId: null,
      sshHost: null,
      sshUsername: null,
      sshPassword: null,
      webUrl: null,
      overheatSince: null,
      status: "PENDING",
      errorLog: null,
      startedAt: null,
      endedAt: null,
    },
    {
      id: sFault,
      reservationId: rFault,
      containerId: "sdl-gpu-server-91bc44d0",
      sshHost: null,
      sshUsername: null,
      sshPassword: null,
      webUrl: null,
      overheatSince: iso(-27 * hr - 312_000),
      status: "FAULT_INTERRUPTED",
      errorLog: `[SmartDevLab Fault Report]\nTimestamp: ${iso(-27 * hr)}\nNode: GPU-Node-A100-01 (GPU Server)\nContainer: sdl-gpu-server-91bc44d0\nReason: Server overheating (91.4°C >= 85.0°C) sustained for 312s (>= 5 minutes).\nAction: Session cleanly interrupted and compute node released.`,
      startedAt: iso(-28 * hr),
      endedAt: iso(-27 * hr),
    },
    {
      id: sDone,
      reservationId: rDone,
      containerId: "sdl-gpu-server-44de10a8",
      sshHost: null,
      sshUsername: null,
      sshPassword: null,
      webUrl: null,
      overheatSince: null,
      status: "STOPPED",
      errorLog: null,
      startedAt: iso(-20 * hr),
      endedAt: iso(-18 * hr),
    },
  ];

  const telemetry: TelemetryEntity[] = [
    { id: crypto.randomUUID(), sessionId: sActive, cpuPct: 46.5, gpuMemMb: 3200, gpuMemLimitMb: 8192, tempC: 54.2, crashed: false, recordedAt: iso(-20 * min) },
    { id: crypto.randomUUID(), sessionId: sActive, cpuPct: 58.0, gpuMemMb: 4120, gpuMemLimitMb: 8192, tempC: 59.8, crashed: false, recordedAt: iso(-10 * min) },
    { id: crypto.randomUUID(), sessionId: sActive, cpuPct: 63.4, gpuMemMb: 4650, gpuMemLimitMb: 8192, tempC: 62.1, crashed: false, recordedAt: iso(-2 * min) },
    { id: crypto.randomUUID(), sessionId: sFault, cpuPct: 94.2, gpuMemMb: 74200, gpuMemLimitMb: 81920, tempC: 91.4, crashed: false, recordedAt: iso(-27 * hr) },
    { id: crypto.randomUUID(), sessionId: sDone, cpuPct: 71.0, gpuMemMb: 28400, gpuMemLimitMb: 49152, tempC: 67.5, crashed: false, recordedAt: iso(-18 * hr) },
  ];

  const loans: LoanEntity[] = [
    { id: crypto.randomUUID(), reservationId: rPickup, qrToken: "SDL-QR-Q30101AA", doorUnlocked: false, checkoutAt: null, dueAt: iso(6 * hr), returnedAt: null, penaltyApplied: false, penaltyHours: 0 },
    { id: crypto.randomUUID(), reservationId: rLoanActive, qrToken: "SDL-QR-Q30102BB", doorUnlocked: false, checkoutAt: iso(-55 * min), dueAt: iso(4 * hr), returnedAt: null, penaltyApplied: false, penaltyHours: 0 },
    { id: crypto.randomUUID(), reservationId: rLoanOverdue, qrToken: "SDL-QR-VV0103CC", doorUnlocked: false, checkoutAt: iso(-8 * hr), dueAt: iso(-2 * hr), returnedAt: null, penaltyApplied: true, penaltyHours: 5.0 },
    { id: crypto.randomUUID(), reservationId: rLoanRet, qrToken: "SDL-QR-KT0201DD", doorUnlocked: false, checkoutAt: iso(-48 * hr), dueAt: iso(-42 * hr), returnedAt: iso(-43 * hr), penaltyApplied: false, penaltyHours: 0 },
  ];

  const quotas: QuotaTxEntity[] = [
    { id: crypto.randomUUID(), userId: amineId, deltaHours: 25.0, reason: "INITIAL", note: "Semester starter quota", createdAt: iso(-7 * 24 * hr) },
    { id: crypto.randomUUID(), userId: amineId, deltaHours: -2.0, reason: "FREEZE", note: "Frozen for GPU-Node-A100-01", createdAt: iso(-28 * hr) },
    { id: crypto.randomUUID(), userId: amineId, deltaHours: -2.0, reason: "FREEZE", note: "Frozen for IoT-Cluster-Jetson-01", createdAt: iso(-35 * min) },
    { id: crypto.randomUUID(), userId: amineId, deltaHours: -2.0, reason: "FREEZE", note: "Frozen for IoT-Cluster-RPi5-02", createdAt: iso(-15 * min) },
    { id: crypto.randomUUID(), userId: amineId, deltaHours: 3.0, reason: "BONUS", note: "Lab workshop bonus hours", createdAt: iso(-2 * hr) },
    { id: crypto.randomUUID(), userId: saraId, deltaHours: 25.0, reason: "INITIAL", note: "Semester starter quota", createdAt: iso(-7 * 24 * hr) },
    { id: crypto.randomUUID(), userId: saraId, deltaHours: 15.0, reason: "BONUS", note: "Final-year PFE GPU allocation", createdAt: iso(-3 * 24 * hr) },
    { id: crypto.randomUUID(), userId: saraId, deltaHours: -2.0, reason: "FREEZE", note: "Frozen for GPU-Node-L40S-02", createdAt: iso(-20 * hr) },
    { id: crypto.randomUUID(), userId: youssefId, deltaHours: 14.5, reason: "INITIAL", note: "Semester starter quota", createdAt: iso(-7 * 24 * hr) },
    { id: crypto.randomUUID(), userId: nadiaId, deltaHours: 13.0, reason: "INITIAL", note: "Semester starter quota", createdAt: iso(-7 * 24 * hr) },
    { id: crypto.randomUUID(), userId: nadiaId, deltaHours: -5.0, reason: "PENALTY", note: "Overdue equipment penalty for VR-Headset-Vive-02", createdAt: iso(-2 * hr) },
  ];

  return { users, images, resources, reservations, sessions, telemetry, loans, quotas };
}

const g = globalThis as unknown as { __sdlMemStore?: DataSnapshot; __sdlNeonReady?: boolean };

function getNeonUrl(): string | null {
  return process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.NEON_DATABASE_URL || null;
}

export function isNeonConfigured(): boolean {
  return Boolean(getNeonUrl());
}

/**
 * Ensures Neon PostgreSQL schema exists and seeds demo rows if users table is empty.
 */
async function ensureNeonInitialized(sql: NeonQueryFunction<false, false>): Promise<void> {
  if (g.__sdlNeonReady) return;

  await sql`
    CREATE TABLE IF NOT EXISTS sdl_kv_state (
      id TEXT PRIMARY KEY,
      payload JSONB NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  const existing = (await sql`SELECT payload FROM sdl_kv_state WHERE id = 'main'`) as Record<string, unknown>[];
  if (existing.length === 0) {
    const seed = createSeedSnapshot();
    await sql`INSERT INTO sdl_kv_state (id, payload) VALUES ('main', ${JSON.stringify(seed)}::jsonb) ON CONFLICT (id) DO NOTHING`;
  }
  g.__sdlNeonReady = true;
}

export async function loadStore(): Promise<DataSnapshot> {
  const neonUrl = getNeonUrl();
  if (neonUrl) {
    const sql = neon(neonUrl);
    await ensureNeonInitialized(sql);
    const rows = (await sql`SELECT payload FROM sdl_kv_state WHERE id = 'main'`) as { payload: DataSnapshot }[];
    return rows[0].payload;
  }

  if (!g.__sdlMemStore) {
    g.__sdlMemStore = createSeedSnapshot();
  }
  return g.__sdlMemStore;
}

export async function saveStore(snapshot: DataSnapshot): Promise<void> {
  const neonUrl = getNeonUrl();
  if (neonUrl) {
    const sql = neon(neonUrl);
    await sql`UPDATE sdl_kv_state SET payload = ${JSON.stringify(snapshot)}::jsonb, updated_at = NOW() WHERE id = 'main'`;
    return;
  }
  g.__sdlMemStore = snapshot;
}
