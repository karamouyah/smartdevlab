import crypto from "node:crypto";
import type { VercelRequest, VercelResponse } from "@vercel/node";
import { checkPassword, hashPassword, signJwt, verifyJwt } from "./_lib/auth.js";
import {
  isNeonConfigured,
  loadStore,
  saveStore,
  type DataSnapshot,
  type LoanEntity,
  type ReservationEntity,
  type SessionEntity,
  type UserEntity,
} from "./_lib/store.js";

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

function userDto(u: UserEntity) {
  return {
    id: u.id,
    fullName: u.fullName,
    email: u.email,
    role: u.role,
    hourQuota: u.hourQuota,
    blocked: u.blocked,
  };
}

function reservationDto(db: DataSnapshot, r: ReservationEntity) {
  const student = db.users.find((u) => u.id === r.studentId)!;
  const resource = db.resources.find((res) => res.id === r.resourceId)!;
  const image = r.imageId ? db.images.find((i) => i.id === r.imageId) ?? null : null;
  return {
    id: r.id,
    studentId: r.studentId,
    studentName: student?.fullName ?? "Student",
    resource,
    image,
    startAt: r.startAt,
    endAt: r.endAt,
    frozenHours: r.frozenHours,
    status: r.status,
  };
}

function sessionDto(db: DataSnapshot, s: SessionEntity) {
  const res = db.reservations.find((r) => r.id === s.reservationId)!;
  return {
    id: s.id,
    reservation: reservationDto(db, res),
    containerId: s.containerId,
    sshHost: s.sshHost,
    sshUsername: s.sshUsername,
    sshPassword: s.sshPassword,
    webUrl: s.webUrl,
    overheatSince: s.overheatSince,
    status: s.status,
    errorLog: s.errorLog,
    startedAt: s.startedAt,
    endedAt: s.endedAt,
  };
}

function loanDto(db: DataSnapshot, l: LoanEntity) {
  const res = db.reservations.find((r) => r.id === l.reservationId)!;
  return {
    id: l.id,
    reservation: reservationDto(db, res),
    qrToken: l.qrToken,
    doorUnlocked: l.doorUnlocked,
    checkoutAt: l.checkoutAt,
    dueAt: l.dueAt,
    returnedAt: l.returnedAt,
    penaltyApplied: l.penaltyApplied,
    penaltyHours: l.penaltyHours,
  };
}

function deploySession(db: DataSnapshot, reservation: ReservationEntity, nowIso: string): SessionEntity {
  let session = db.sessions.find((s) => s.reservationId === reservation.id);
  if (!session) {
    session = {
      id: crypto.randomUUID(),
      reservationId: reservation.id,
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
    };
    db.sessions.push(session);
  }
  const node = db.resources.find((r) => r.id === reservation.resourceId)!;
  const shortId = crypto.randomUUID().slice(0, 8);
  session.containerId = `sdl-${node.hardwareType.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${shortId}`;
  session.sshHost = `${node.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.lab.smartdevlab.edu`;
  session.sshUsername = `stu_${shortId.slice(0, 5)}`;
  session.sshPassword = crypto.randomBytes(6).toString("base64url");
  session.webUrl = `https://ide.smartdevlab.edu/sessions/${shortId}`;
  session.status = "RUNNING";
  session.startedAt = nowIso;

  reservation.status = "ACTIVE";
  node.status = "IN_USE";
  return session;
}

function runDueAutomations(db: DataSnapshot): boolean {
  let changed = false;
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();

  for (const r of db.reservations) {
    const res = db.resources.find((x) => x.id === r.resourceId);
    if (res?.category === "COMPUTE" && r.status === "RESERVED" && res.status !== "MAINTENANCE") {
      if (new Date(r.startAt).getTime() <= nowMs) {
        deploySession(db, r, nowIso);
        changed = true;
      }
    }
  }

  for (const l of db.loans) {
    if (l.checkoutAt && !l.returnedAt && !l.penaltyApplied && new Date(l.dueAt).getTime() < nowMs) {
      const r = db.reservations.find((x) => x.id === l.reservationId);
      const student = r ? db.users.find((u) => u.id === r.studentId) : undefined;
      if (student && r) {
        const res = db.resources.find((x) => x.id === r.resourceId);
        student.blocked = true;
        student.hourQuota = Math.max(0, round2(student.hourQuota - 5.0));
        db.quotas.unshift({
          id: crypto.randomUUID(),
          userId: student.id,
          deltaHours: -5.0,
          reason: "PENALTY",
          note: `Overdue equipment penalty for ${res?.name ?? "kit"}`,
          createdAt: nowIso,
        });
        l.penaltyApplied = true;
        l.penaltyHours = 5.0;
        changed = true;
      }
    }
  }
  return changed;
}

function parseBody(req: VercelRequest): Record<string, unknown> {
  if (!req.body) return {};
  if (typeof req.body === "string") {
    try {
      return JSON.parse(req.body) as Record<string, unknown>;
    } catch {
      return {};
    }
  }
  return req.body as Record<string, unknown>;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,PUT,PATCH,DELETE,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type,Authorization");
  if (req.method === "OPTIONS") return res.status(204).end();

  const url = new URL(req.url || "/", "http://localhost");
  const queryPath = url.searchParams.get("path");
  const rawPath = queryPath ? (queryPath.startsWith("/") ? queryPath : `/${queryPath}`) : url.pathname.replace(/^\/api\/v1/, "");
  const path = rawPath === "" ? "/" : rawPath;
  const method = req.method || "GET";

  try {
    const db = await loadStore();
    if (runDueAutomations(db)) {
      await saveStore(db);
    }

    if (method === "GET" && path === "/health") {
      return res.json({ status: "ok", storage: isNeonConfigured() ? "neon-postgres" : "memory-demo" });
    }

    // 1. AUTH
    if (method === "POST" && path === "/auth/login") {
      const { email = "", password = "" } = parseBody(req) as { email?: string; password?: string };
      const user = db.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
      if (!user || !checkPassword(password, user.passwordHash)) {
        return res.status(401).json({ error: "Invalid email or password" });
      }
      return res.json({ token: signJwt(user.id, user.role), user: userDto(user) });
    }

    if (method === "POST" && path === "/auth/register") {
      const { fullName = "", email = "", password = "" } = parseBody(req) as {
        fullName?: string;
        email?: string;
        password?: string;
      };
      if (!fullName.trim() || !email.trim() || password.length < 6) {
        return res.status(400).json({ error: "Valid name, email, and 6+ character password required" });
      }
      if (db.users.some((u) => u.email.toLowerCase() === email.trim().toLowerCase())) {
        return res.status(409).json({ error: "Email already registered" });
      }
      const student: UserEntity = {
        id: crypto.randomUUID(),
        fullName: fullName.trim(),
        email: email.trim().toLowerCase(),
        passwordHash: hashPassword(password),
        role: "STUDENT",
        hourQuota: 20.0,
        blocked: false,
        createdAt: new Date().toISOString(),
      };
      db.users.push(student);
      db.quotas.unshift({
        id: crypto.randomUUID(),
        userId: student.id,
        deltaHours: 20.0,
        reason: "INITIAL",
        note: "Initial student semester quota",
        createdAt: new Date().toISOString(),
      });
      await saveStore(db);
      return res.json({ token: signJwt(student.id, student.role), user: userDto(student) });
    }

    // 2. PUBLIC HARDWARE / LOCKER / TELEMETRY ENDPOINTS
    if (method === "POST" && path === "/telemetry/ingest") {
      const body = parseBody(req) as {
        sessionId: string;
        cpuPct: number;
        gpuMemMb: number;
        gpuMemLimitMb: number;
        tempC: number;
        crashed: boolean;
        timestamp?: string;
      };
      const session = db.sessions.find((s) => s.id === body.sessionId);
      if (!session) return res.status(404).json({ error: "Compute session not found" });
      if (session.status !== "RUNNING") return res.status(409).json({ error: "Session is not RUNNING" });

      const nowIso = body.timestamp || new Date().toISOString();
      const nowMs = new Date(nowIso).getTime();
      const logEntry = {
        id: crypto.randomUUID(),
        sessionId: session.id,
        cpuPct: Number(body.cpuPct),
        gpuMemMb: Number(body.gpuMemMb),
        gpuMemLimitMb: Number(body.gpuMemLimitMb),
        tempC: Number(body.tempC),
        crashed: Boolean(body.crashed),
        recordedAt: nowIso,
      };
      db.telemetry.unshift(logEntry);

      let faultReason: string | null = null;
      if (logEntry.crashed) {
        faultReason = "Application process crashed unexpectedly inside container.";
      } else if (logEntry.gpuMemMb > logEntry.gpuMemLimitMb) {
        faultReason = `Allocated GPU/RAM memory exceeded (${logEntry.gpuMemMb} MB > ${logEntry.gpuMemLimitMb} MB limit).`;
      } else if (logEntry.tempC >= 85.0) {
        if (!session.overheatSince) {
          session.overheatSince = nowIso;
        } else {
          const elapsedSecs = Math.floor((nowMs - new Date(session.overheatSince).getTime()) / 1000);
          if (elapsedSecs >= 300) {
            faultReason = `Server overheating (${logEntry.tempC}°C >= 85.0°C) sustained for ${elapsedSecs}s (>= 5 minutes).`;
          }
        }
      } else {
        session.overheatSince = null;
      }

      if (faultReason) {
        const resv = db.reservations.find((r) => r.id === session.reservationId)!;
        const node = db.resources.find((r) => r.id === resv.resourceId)!;
        session.status = "FAULT_INTERRUPTED";
        session.endedAt = nowIso;
        session.errorLog = `[SmartDevLab Fault Report]\nTimestamp: ${nowIso}\nNode: ${node.name} (${node.hardwareType})\nContainer: ${session.containerId}\nReason: ${faultReason}\nAction: Session cleanly interrupted and compute node released.`;
        resv.status = "INTERRUPTED";
        if (node.status !== "MAINTENANCE") node.status = "AVAILABLE";
        await saveStore(db);
        return res.json({ session: sessionDto(db, session), log: logEntry, interrupted: true, reason: faultReason });
      }

      await saveStore(db);
      return res.json({ session: sessionDto(db, session), log: logEntry, interrupted: false, reason: null });
    }

    if (method === "GET" && path === "/locker/loans") {
      return res.json(db.loans.map((l) => loanDto(db, l)));
    }

    if (method === "POST" && path === "/locker/scan-qr") {
      const { qrToken = "" } = parseBody(req) as { qrToken?: string };
      const loan = db.loans.find((l) => l.qrToken.toLowerCase() === qrToken.trim().toLowerCase());
      if (!loan) return res.status(404).json({ error: "Invalid smart locker QR token" });
      if (loan.returnedAt) return res.status(409).json({ error: "This equipment loan has already been returned" });
      if (loan.checkoutAt) return res.status(409).json({ error: "Equipment already checked out" });
      loan.doorUnlocked = true;
      await saveStore(db);
      return res.json(loanDto(db, loan));
    }

    if (method === "POST" && path === "/locker/close-door") {
      const { qrToken = "" } = parseBody(req) as { qrToken?: string };
      const loan = db.loans.find((l) => l.qrToken.toLowerCase() === qrToken.trim().toLowerCase());
      if (!loan) return res.status(404).json({ error: "Invalid smart locker QR token" });
      if (!loan.doorUnlocked) return res.status(409).json({ error: "Scan QR code to unlock the locker door first" });
      if (loan.checkoutAt) return res.status(409).json({ error: "Loan countdown already started" });
      loan.doorUnlocked = false;
      loan.checkoutAt = new Date().toISOString();
      const resv = db.reservations.find((r) => r.id === loan.reservationId)!;
      resv.status = "ACTIVE";
      const kit = db.resources.find((r) => r.id === resv.resourceId)!;
      kit.status = "IN_USE";
      await saveStore(db);
      return res.json(loanDto(db, loan));
    }

    if (method === "POST" && path === "/locker/return") {
      const { qrToken = "" } = parseBody(req) as { qrToken?: string };
      const loan = db.loans.find((l) => l.qrToken.toLowerCase() === qrToken.trim().toLowerCase());
      if (!loan) return res.status(404).json({ error: "Invalid smart locker QR token" });
      if (!loan.checkoutAt) return res.status(409).json({ error: "Equipment has not been checked out yet" });
      if (loan.returnedAt) return res.status(409).json({ error: "Equipment already returned" });

      const nowIso = new Date().toISOString();
      loan.returnedAt = nowIso;
      loan.doorUnlocked = false;
      const resv = db.reservations.find((r) => r.id === loan.reservationId)!;
      resv.status = "COMPLETED";
      const kit = db.resources.find((r) => r.id === resv.resourceId)!;
      if (kit.status !== "MAINTENANCE") kit.status = "AVAILABLE";

      const student = db.users.find((u) => u.id === resv.studentId)!;
      const hasOtherOverdue = db.loans.some((other) => {
        if (!other.checkoutAt || other.returnedAt) return false;
        const r2 = db.reservations.find((x) => x.id === other.reservationId);
        return r2?.studentId === student.id && new Date(other.dueAt).getTime() < Date.now();
      });
      if (!hasOtherOverdue) student.blocked = false;
      await saveStore(db);
      return res.json(loanDto(db, loan));
    }

    if (method === "POST" && path === "/locker/check-overdue") {
      let penalized = 0;
      const nowMs = Date.now();
      const nowIso = new Date(nowMs).toISOString();
      for (const l of db.loans) {
        if (l.checkoutAt && !l.returnedAt && !l.penaltyApplied && new Date(l.dueAt).getTime() < nowMs) {
          const r = db.reservations.find((x) => x.id === l.reservationId);
          const student = r ? db.users.find((u) => u.id === r.studentId) : undefined;
          if (student && r) {
            const resObj = db.resources.find((x) => x.id === r.resourceId);
            student.blocked = true;
            student.hourQuota = Math.max(0, round2(student.hourQuota - 5.0));
            db.quotas.unshift({
              id: crypto.randomUUID(),
              userId: student.id,
              deltaHours: -5.0,
              reason: "PENALTY",
              note: `Overdue equipment penalty for ${resObj?.name ?? "kit"}`,
              createdAt: nowIso,
            });
            l.penaltyApplied = true;
            l.penaltyHours = 5.0;
            penalized++;
          }
        }
      }
      if (penalized > 0) await saveStore(db);
      return res.json({ penalizedLoans: penalized });
    }

    // 3. AUTHENTICATED ROUTES
    const claims = verifyJwt(req.headers.authorization);
    if (!claims) return res.status(401).json({ error: "Authentication required" });

    const currentUser = db.users.find((u) => u.id === claims.sub);
    if (!currentUser) return res.status(401).json({ error: "User not found" });

    if (method === "GET" && path === "/users/me") {
      return res.json(userDto(currentUser));
    }

    if (method === "GET" && path === "/users/me/quotas") {
      const list = db.quotas
        .filter((q) => q.userId === currentUser.id)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, 20);
      return res.json(list);
    }

    if (method === "GET" && path === "/resources") {
      const cat = url.searchParams.get("category");
      const list = db.resources
        .filter((r) => !cat || r.category === cat)
        .sort((a, b) => a.name.localeCompare(b.name));
      return res.json(list);
    }

    if (method === "GET" && path === "/images") {
      const includeInactive = url.searchParams.get("includeInactive") === "true";
      const list = db.images
        .filter((i) => includeInactive || i.active)
        .sort((a, b) => a.name.localeCompare(b.name));
      return res.json(list);
    }

    if (method === "POST" && path === "/reservations/compute") {
      const { resourceId, imageId, startAt, endAt } = parseBody(req) as {
        resourceId: string;
        imageId: string;
        startAt: string;
        endAt: string;
      };
      if (currentUser.blocked) {
        return res.status(403).json({ error: "Account blocked due to unreturned equipment. Return overdue hardware first." });
      }
      const node = db.resources.find((r) => r.id === resourceId && r.category === "COMPUTE");
      if (!node) return res.status(404).json({ error: "Compute node not found" });
      if (node.status === "MAINTENANCE") return res.status(409).json({ error: "Resource is isolated for maintenance" });
      const image = db.images.find((i) => i.id === imageId);
      if (!image || !image.active) return res.status(400).json({ error: "Selected software image is unavailable" });

      const sMs = new Date(startAt).getTime();
      const eMs = new Date(endAt).getTime();
      if (!(eMs > sMs)) return res.status(400).json({ error: "endAt must be strictly after startAt" });

      const overlaps = db.reservations.some(
        (r) =>
          r.resourceId === node.id &&
          (r.status === "RESERVED" || r.status === "ACTIVE") &&
          new Date(r.startAt).getTime() < eMs &&
          new Date(r.endAt).getTime() > sMs
      );
      if (overlaps) return res.status(409).json({ error: "Resource is already reserved during the requested time slot" });

      const hours = round2((eMs - sMs) / 3_600_000);
      if (currentUser.hourQuota < hours) {
        return res.status(409).json({ error: `Insufficient hour quota: required ${hours}h, available ${currentUser.hourQuota}h` });
      }

      currentUser.hourQuota = round2(currentUser.hourQuota - hours);
      const reservation: ReservationEntity = {
        id: crypto.randomUUID(),
        studentId: currentUser.id,
        resourceId: node.id,
        imageId: image.id,
        startAt,
        endAt,
        frozenHours: hours,
        status: "RESERVED",
      };
      db.reservations.push(reservation);
      db.quotas.unshift({
        id: crypto.randomUUID(),
        userId: currentUser.id,
        deltaHours: -hours,
        reason: "FREEZE",
        note: `Frozen for compute slot on ${node.name}`,
        createdAt: new Date().toISOString(),
      });
      const session: SessionEntity = {
        id: crypto.randomUUID(),
        reservationId: reservation.id,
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
      };
      db.sessions.push(session);
      await saveStore(db);
      return res.json(sessionDto(db, session));
    }

    if (method === "POST" && path === "/reservations/equipment") {
      const { resourceId, startAt, endAt } = parseBody(req) as {
        resourceId: string;
        startAt: string;
        endAt: string;
      };
      if (currentUser.blocked) {
        return res.status(403).json({ error: "Account blocked due to unreturned equipment. Return overdue hardware first." });
      }
      const kit = db.resources.find((r) => r.id === resourceId && r.category === "EQUIPMENT");
      if (!kit) return res.status(404).json({ error: "Equipment kit not found" });
      if (kit.status === "MAINTENANCE") return res.status(409).json({ error: "Resource is isolated for maintenance" });

      const sMs = new Date(startAt).getTime();
      const eMs = new Date(endAt).getTime();
      if (!(eMs > sMs)) return res.status(400).json({ error: "endAt must be strictly after startAt" });

      const overlaps = db.reservations.some(
        (r) =>
          r.resourceId === kit.id &&
          (r.status === "RESERVED" || r.status === "ACTIVE") &&
          new Date(r.startAt).getTime() < eMs &&
          new Date(r.endAt).getTime() > sMs
      );
      if (overlaps) return res.status(409).json({ error: "Equipment is already reserved during this period" });

      const reservation: ReservationEntity = {
        id: crypto.randomUUID(),
        studentId: currentUser.id,
        resourceId: kit.id,
        imageId: null,
        startAt,
        endAt,
        frozenHours: 0,
        status: "RESERVED",
      };
      db.reservations.push(reservation);
      const qrToken = `SDL-QR-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
      const loan: LoanEntity = {
        id: crypto.randomUUID(),
        reservationId: reservation.id,
        qrToken,
        doorUnlocked: false,
        checkoutAt: null,
        dueAt: endAt,
        returnedAt: null,
        penaltyApplied: false,
        penaltyHours: 0,
      };
      db.loans.push(loan);
      await saveStore(db);
      return res.json(loanDto(db, loan));
    }

    const cancelMatch = path.match(/^\/reservations\/([^/]+)\/cancel$/);
    if (method === "POST" && cancelMatch) {
      const resv = db.reservations.find((r) => r.id === cancelMatch[1]);
      if (!resv) return res.status(404).json({ error: "Reservation not found" });
      if (resv.studentId !== currentUser.id) return res.status(403).json({ error: "Forbidden" });
      if (resv.status !== "RESERVED") return res.status(409).json({ error: "Only RESERVED bookings can be cancelled" });
      resv.status = "CANCELLED";
      if (resv.frozenHours > 0) {
        currentUser.hourQuota = round2(currentUser.hourQuota + resv.frozenHours);
        const node = db.resources.find((r) => r.id === resv.resourceId);
        db.quotas.unshift({
          id: crypto.randomUUID(),
          userId: currentUser.id,
          deltaHours: resv.frozenHours,
          reason: "RELEASE",
          note: `Released from cancelled reservation on ${node?.name ?? "node"}`,
          createdAt: new Date().toISOString(),
        });
      }
      await saveStore(db);
      return res.json(reservationDto(db, resv));
    }

    if (method === "GET" && path === "/sessions/my") {
      const myResIds = new Set(db.reservations.filter((r) => r.studentId === currentUser.id).map((r) => r.id));
      const list = db.sessions
        .filter((s) => myResIds.has(s.reservationId))
        .sort((a, b) => (b.startedAt ?? "").localeCompare(a.startedAt ?? ""))
        .map((s) => sessionDto(db, s));
      return res.json(list);
    }

    const deployMatch = path.match(/^\/sessions\/deploy\/([^/]+)$/);
    if (method === "POST" && deployMatch) {
      const resv = db.reservations.find((r) => r.id === deployMatch[1]);
      if (!resv) return res.status(404).json({ error: "Reservation not found" });
      if (resv.status !== "RESERVED") return res.status(409).json({ error: "Reservation is not in RESERVED state" });
      const node = db.resources.find((r) => r.id === resv.resourceId)!;
      if (node.status === "MAINTENANCE") return res.status(409).json({ error: "Node is isolated for maintenance" });
      const session = deploySession(db, resv, new Date().toISOString());
      await saveStore(db);
      return res.json(sessionDto(db, session));
    }

    const completeMatch = path.match(/^\/sessions\/([^/]+)\/complete$/);
    if (method === "POST" && completeMatch) {
      const session = db.sessions.find((s) => s.id === completeMatch[1]);
      if (!session) return res.status(404).json({ error: "Session not found" });
      if (session.status !== "RUNNING") return res.status(409).json({ error: "Session is not RUNNING" });
      session.status = "STOPPED";
      session.endedAt = new Date().toISOString();
      const resv = db.reservations.find((r) => r.id === session.reservationId)!;
      resv.status = "COMPLETED";
      const node = db.resources.find((r) => r.id === resv.resourceId)!;
      if (node.status !== "MAINTENANCE") node.status = "AVAILABLE";
      await saveStore(db);
      return res.json(sessionDto(db, session));
    }

    if (method === "GET" && path === "/loans/my") {
      const myResIds = new Set(db.reservations.filter((r) => r.studentId === currentUser.id).map((r) => r.id));
      const list = db.loans
        .filter((l) => myResIds.has(l.reservationId))
        .sort((a, b) => b.dueAt.localeCompare(a.dueAt))
        .map((l) => loanDto(db, l));
      return res.json(list);
    }

    // 4. ADMIN / TECHNICIAN ROUTES
    if (path.startsWith("/admin/")) {
      if (claims.role !== "TECHNICIAN") {
        return res.status(403).json({ error: "Technician privileges required" });
      }

      if (method === "GET" && path === "/admin/health") {
        const list = [...db.resources]
          .sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name))
          .map((resource) => {
            const resIds = new Set(db.reservations.filter((r) => r.resourceId === resource.id).map((r) => r.id));
            const sessIds = new Set(db.sessions.filter((s) => resIds.has(s.reservationId)).map((s) => s.id));
            const latestTelemetry =
              db.telemetry
                .filter((t) => sessIds.has(t.sessionId))
                .sort((a, b) => b.recordedAt.localeCompare(a.recordedAt))[0] ?? null;
            return { resource, latestTelemetry };
          });
        return res.json(list);
      }

      const isolateMatch = path.match(/^\/admin\/nodes\/([^/]+)\/isolate$/);
      if (method === "PATCH" && isolateMatch) {
        const resource = db.resources.find((r) => r.id === isolateMatch[1]);
        if (!resource) return res.status(404).json({ error: "Resource not found" });
        const { isolated } = parseBody(req) as { isolated?: boolean };
        resource.status = isolated ? "MAINTENANCE" : "AVAILABLE";
        await saveStore(db);
        return res.json(resource);
      }

      if (method === "GET" && path === "/admin/students") {
        const list = db.users
          .filter((u) => u.role === "STUDENT")
          .sort((a, b) => a.fullName.localeCompare(b.fullName))
          .map(userDto);
        return res.json(list);
      }

      if (method === "POST" && path === "/admin/quotas/bonus") {
        const { studentId, hours, note } = parseBody(req) as {
          studentId: string;
          hours: number;
          note?: string;
        };
        if (!(hours > 0)) return res.status(400).json({ error: "Bonus hours must be positive" });
        const student = db.users.find((u) => u.id === studentId);
        if (!student) return res.status(404).json({ error: "Student not found" });
        student.hourQuota = round2(student.hourQuota + Number(hours));
        db.quotas.unshift({
          id: crypto.randomUUID(),
          userId: student.id,
          deltaHours: Number(hours),
          reason: "BONUS",
          note: note?.trim() || "Final-year / project quota allocation",
          createdAt: new Date().toISOString(),
        });
        await saveStore(db);
        return res.json(userDto(student));
      }

      if (method === "POST" && path === "/admin/images") {
        const { name = "", version = "", osBase = "", dockerRef = "" } = parseBody(req) as {
          name?: string;
          version?: string;
          osBase?: string;
          dockerRef?: string;
        };
        const img = {
          id: crypto.randomUUID(),
          name: name.trim(),
          version: version.trim(),
          osBase: osBase.trim(),
          dockerRef: dockerRef.trim(),
          active: true,
        };
        db.images.push(img);
        await saveStore(db);
        return res.json(img);
      }

      const imgToggleMatch = path.match(/^\/admin\/images\/([^/]+)$/);
      if (method === "PATCH" && imgToggleMatch) {
        const img = db.images.find((i) => i.id === imgToggleMatch[1]);
        if (!img) return res.status(404).json({ error: "Software image not found" });
        const { active } = parseBody(req) as { active?: boolean };
        img.active = Boolean(active);
        await saveStore(db);
        return res.json(img);
      }
    }

    return res.status(404).json({ error: `Route not found: ${method} ${path}` });
  } catch (err) {
    console.error("SmartDevLab API error:", err);
    return res.status(500).json({ error: (err as Error).message || "Internal server error" });
  }
}
