import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import {
  Activity,
  AlertTriangle,
  Box,
  Check,
  Clock,
  Copy,
  ExternalLink,
  Flame,
  Play,
  QrCode,
  Terminal,
  Trash2,
} from "lucide-react";
import { api } from "../../api";
import { AppShell } from "../../components/AppShell";
import { useAuth } from "../../context/AuthContext";
import type { ComputeSession, EquipmentLoan, QuotaTransaction } from "../../types";

export const StudentDashboard: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const [sessions, setSessions] = useState<ComputeSession[]>([]);
  const [loans, setLoans] = useState<EquipmentLoan[]>([]);
  const [quotas, setQuotas] = useState<QuotaTransaction[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadAll = async () => {
    try {
      const [s, l, q] = await Promise.all([api.mySessions(), api.myLoans(), api.myQuotaHistory()]);
      setSessions(s);
      setLoans(l);
      setQuotas(q);
      await refreshUser();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  useEffect(() => {
    void loadAll();
  }, []);

  const copySsh = (session: ComputeSession) => {
    const cmd = `ssh ${session.sshUsername}@${session.sshHost}`;
    void navigator.clipboard.writeText(cmd);
    setCopiedId(session.id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const handleDeployNow = async (reservationId: string) => {
    setError(null);
    try {
      await api.deployNow(reservationId);
      setMessage("Container instantiated via Orchestrator. SSH & Web IDE credentials are ready.");
      await loadAll();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleComplete = async (sessionId: string) => {
    setError(null);
    try {
      await api.completeSession(sessionId);
      setMessage("Session completed cleanly and compute node released.");
      await loadAll();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleCancel = async (reservationId: string) => {
    setError(null);
    try {
      await api.cancelReservation(reservationId);
      setMessage("Reservation cancelled and frozen hours returned to your balance.");
      await loadAll();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const simulateTelemetry = async (sessionId: string, mode: "normal" | "oom" | "crash" | "overheat5m") => {
    setError(null);
    try {
      if (mode === "overheat5m") {
        const t0 = new Date(Date.now() - 310_000).toISOString();
        await api.ingestTelemetry({
          sessionId,
          cpuPct: 92,
          gpuMemMb: 12000,
          gpuMemLimitMb: 32000,
          tempC: 91.5,
          crashed: false,
          timestamp: t0,
        });
        const res = await api.ingestTelemetry({
          sessionId,
          cpuPct: 95,
          gpuMemMb: 12200,
          gpuMemLimitMb: 32000,
          tempC: 92.8,
          crashed: false,
          timestamp: new Date().toISOString(),
        });
        setMessage(res.interrupted ? `Session cleanly interrupted: ${res.reason}` : "Overheat recorded.");
      } else {
        const res = await api.ingestTelemetry({
          sessionId,
          cpuPct: mode === "normal" ? 64 : 88,
          gpuMemMb: mode === "oom" ? 36000 : 10240,
          gpuMemLimitMb: 32000,
          tempC: 68.0,
          crashed: mode === "crash",
        });
        setMessage(res.interrupted ? `Session cleanly interrupted: ${res.reason}` : "Healthy telemetry logged (68.0°C, 64% CPU).");
      }
      await loadAll();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const activeSessionsCount = sessions.filter((s) => s.status === "RUNNING").length;
  const activeLoansCount = loans.filter((l) => !l.returnedAt).length;

  return (
    <AppShell
      title="Student Lab Console"
      subtitle="Manage compute containers, SSH/Web credentials, smart locker QR codes, and hour quotas"
    >
      {user?.blocked && (
        <div className="alert alert-error">
          <AlertTriangle size={18} />
          <div>
            <strong>Account Blocked:</strong> You have an overdue physical equipment loan. Return it at the{" "}
            <Link to="/locker" style={{ color: "#991b1b", fontWeight: 700 }}>Smart Locker Kiosk</Link> to unlock new reservations.
          </div>
        </div>
      )}
      {error && <div className="alert alert-error">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}

      {/* KPI Summary Row */}
      <div className="grid-4" style={{ marginBottom: 18 }}>
        <div className="kpi-card">
          <div>
            <div className="kpi-label">Available Quota</div>
            <div className="kpi-value">{user?.hourQuota.toFixed(1)}h</div>
          </div>
          <div className="kpi-icon"><Clock size={21} /></div>
        </div>
        <div className="kpi-card">
          <div>
            <div className="kpi-label">Running Containers</div>
            <div className="kpi-value">{activeSessionsCount}</div>
          </div>
          <div className="kpi-icon"><Terminal size={21} /></div>
        </div>
        <div className="kpi-card">
          <div>
            <div className="kpi-label">Active Equipment</div>
            <div className="kpi-value">{activeLoansCount}</div>
          </div>
          <div className="kpi-icon"><QrCode size={21} /></div>
        </div>
        <div className="kpi-card">
          <div>
            <div className="kpi-label">Account Status</div>
            <div className="kpi-value" style={{ fontSize: "1.15rem", color: user?.blocked ? "var(--danger)" : "var(--success)" }}>
              {user?.blocked ? "Blocked" : "Good Standing"}
            </div>
          </div>
          <div className="kpi-icon" style={{ background: user?.blocked ? "var(--danger-bg)" : "var(--success-bg)", color: user?.blocked ? "var(--danger)" : "var(--success)" }}>
            <Activity size={21} />
          </div>
        </div>
      </div>

      {/* Compute Sessions */}
      <div className="card">
        <div className="card-header">
          <h3>Compute Reservations &amp; Live Sessions</h3>
          <Link to="/book-compute" className="btn btn-primary" style={{ textDecoration: "none" }}>
            <Terminal size={15} /> + Reserve Compute Slot
          </Link>
        </div>

        {sessions.length === 0 ? (
          <p style={{ color: "var(--muted)", margin: 0 }}>
            No compute sessions booked yet. Click <strong>+ Reserve Compute Slot</strong> to launch a GPU or IoT environment.
          </p>
        ) : (
          sessions.map((s) => (
            <div key={s.id} style={{ border: "1px solid var(--border)", borderRadius: 10, padding: 16, marginBottom: 12, background: "var(--surface-subtle)" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 10 }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: "1rem" }}>
                    {s.reservation.resource.name}{" "}
                    <span style={{ fontWeight: 500, color: "var(--muted)", fontSize: "0.86rem" }}>
                      &bull; {s.reservation.image?.name} ({s.reservation.image?.version})
                    </span>
                  </div>
                  <div style={{ fontSize: "0.82rem", color: "var(--muted)", marginTop: 2 }}>
                    {new Date(s.reservation.startAt).toLocaleString()} &rarr; {new Date(s.reservation.endAt).toLocaleString()} &bull; Frozen: <strong>{s.reservation.frozenHours}h</strong>
                  </div>
                </div>
                <span className={`badge ${
                  s.status === "RUNNING" ? "badge-ok" :
                  s.status === "FAULT_INTERRUPTED" ? "badge-bad" :
                  s.status === "PENDING" ? "badge-info" : "badge-warn"
                }`}>
                  {s.status}
                </span>
              </div>

              {s.status === "PENDING" && s.reservation.status === "RESERVED" && (
                <div style={{ marginTop: 12, display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <button className="btn btn-primary" onClick={() => handleDeployNow(s.reservation.id)}>
                    <Play size={14} /> Trigger Slot Deployment
                  </button>
                  <button className="btn btn-outline" onClick={() => handleCancel(s.reservation.id)}>
                    <Trash2 size={14} /> Cancel &amp; Refund Hours
                  </button>
                </div>
              )}

              {s.status === "RUNNING" && (
                <div style={{ marginTop: 12 }}>
                  <div style={{ background: "#ffffff", border: "1px solid var(--border)", borderRadius: 8, padding: 12, marginBottom: 10 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 6 }}>
                      <span className="mono"><strong>Container:</strong> {s.containerId}</span>
                      <div style={{ display: "flex", gap: 8 }}>
                        <button className="btn btn-outline" onClick={() => copySsh(s)}>
                          {copiedId === s.id ? <Check size={14} /> : <Copy size={14} />}
                          {copiedId === s.id ? "Copied SSH" : "Copy SSH Command"}
                        </button>
                        {s.webUrl && (
                          <a href={s.webUrl} target="_blank" rel="noreferrer" className="btn btn-outline" style={{ textDecoration: "none" }}>
                            <ExternalLink size={14} /> Web IDE
                          </a>
                        )}
                      </div>
                    </div>
                    <div className="mono" style={{ color: "var(--ink-secondary)" }}>
                      ssh {s.sshUsername}@{s.sshHost} &nbsp;|&nbsp; Password: <strong>{s.sshPassword}</strong>
                    </div>
                  </div>

                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    <button className="btn btn-outline" onClick={() => simulateTelemetry(s.id, "normal")}>
                      <Activity size={14} /> Send Healthy Telemetry
                    </button>
                    <button className="btn btn-warn" onClick={() => simulateTelemetry(s.id, "overheat5m")}>
                      <Flame size={14} /> Simulate &gt;5m Overheat
                    </button>
                    <button className="btn btn-danger" onClick={() => simulateTelemetry(s.id, "oom")}>
                      Simulate OOM
                    </button>
                    <button className="btn btn-danger" onClick={() => simulateTelemetry(s.id, "crash")}>
                      Simulate Crash
                    </button>
                    <button className="btn btn-primary" onClick={() => handleComplete(s.id)}>
                      End Session Cleanly
                    </button>
                  </div>
                </div>
              )}

              {s.errorLog && <pre className="log-box">{s.errorLog}</pre>}
            </div>
          ))
        )}
      </div>

      {/* Equipment Loans + Quota Audit */}
      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <h3>Smart Locker QR Passes</h3>
            <Link to="/book-equipment" className="btn btn-outline" style={{ textDecoration: "none" }}>
              <Box size={14} /> + Reserve Kit
            </Link>
          </div>
          {loans.length === 0 ? (
            <p style={{ color: "var(--muted)", margin: 0 }}>No VR or IoT equipment loans yet.</p>
          ) : (
            loans.map((loan) => (
              <div key={loan.id} style={{ display: "flex", gap: 14, alignItems: "center", padding: 12, border: "1px solid var(--border)", borderRadius: 8, marginBottom: 10 }}>
                <div style={{ padding: 6, background: "#fff", border: "1px solid var(--border)", borderRadius: 6 }}>
                  <QRCodeSVG value={loan.qrToken} size={74} />
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 700 }}>{loan.reservation.resource.name}</div>
                  <div className="mono" style={{ color: "var(--primary)", fontWeight: 600 }}>{loan.qrToken}</div>
                  <div style={{ fontSize: "0.8rem", color: "var(--muted)", margin: "2px 0 6px 0" }}>
                    Cabinet Door #{loan.reservation.resource.lockerDoorId} &bull; Due {new Date(loan.dueAt).toLocaleString()}
                  </div>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    {loan.returnedAt ? (
                      <span className="badge badge-ok">Returned</span>
                    ) : loan.checkoutAt ? (
                      <span className="badge badge-info">Countdown Running</span>
                    ) : (
                      <span className="badge badge-warn">Scan QR at Locker</span>
                    )}
                    {loan.penaltyApplied && (
                      <span className="badge badge-bad">Overdue Penalty (-{loan.penaltyHours}h)</span>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <h3>Hour Quota Ledger</h3>
          </div>
          <table>
            <thead>
              <tr>
                <th>Event</th>
                <th>Hours</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              {quotas.map((q) => (
                <tr key={q.id}>
                  <td><span className="badge badge-info">{q.reason}</span></td>
                  <td style={{ fontWeight: 700, color: q.deltaHours >= 0 ? "var(--success)" : "var(--danger)" }}>
                    {q.deltaHours > 0 ? `+${q.deltaHours}` : q.deltaHours}h
                  </td>
                  <td style={{ fontSize: "0.83rem" }}>{q.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AppShell>
  );
};
