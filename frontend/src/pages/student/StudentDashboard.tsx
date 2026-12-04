import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import {
  Activity,
  AlertTriangle,
  Box,
  Check,
  Copy,
  ExternalLink,
  Flame,
  Play,
  Terminal,
  Trash2,
} from "lucide-react";
import { api } from "../../api";
import { AppShell } from "../../components/AppShell";
import { InfoHint } from "../../components/InfoHint";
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
      setMessage("Container deployed. SSH and Web IDE credentials generated.");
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
      setMessage("Reservation cancelled and frozen hours refunded.");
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
        setMessage(res.interrupted ? `Session cleanly interrupted: ${res.reason}` : "Telemetry pulse ingested (68.0°C, 64% CPU).");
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
      title="Console Overview"
      subtitle="Compute containers, SSH/Web credentials, locker QR passes, and quota ledger"
    >
      {user?.blocked && (
        <div className="alert alert-error">
          <AlertTriangle size={17} />
          <div>
            <strong>Reservations Locked:</strong> Return your overdue equipment at the{" "}
            <Link to="/locker" style={{ color: "#991b1b", fontWeight: 700 }}>Smart Locker Kiosk</Link> to restore booking access.
          </div>
        </div>
      )}
      {error && <div className="alert alert-error">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}

      {/* Hairline Metrics Strip */}
      <div className="metrics-strip">
        <div className="metric-cell">
          <div className="metric-label">Hour Quota Balance</div>
          <div className="metric-value">{user?.hourQuota.toFixed(2)} h</div>
        </div>
        <div className="metric-cell">
          <div className="metric-label">Running Containers</div>
          <div className="metric-value">{activeSessionsCount}</div>
        </div>
        <div className="metric-cell">
          <div className="metric-label">Active Equipment</div>
          <div className="metric-value">{activeLoansCount}</div>
        </div>
        <div className="metric-cell">
          <div className="metric-label">Account Standing</div>
          <div className="metric-value" style={{ fontSize: "1.05rem", paddingTop: 4 }}>
            <span className={`status-tag ${user?.blocked ? "tag-bad" : "tag-ok"}`}>
              <span className={`dot ${user?.blocked ? "dot-red" : "dot-green"}`} />
              {user?.blocked ? "Blocked" : "Active"}
            </span>
          </div>
        </div>
      </div>

      {/* Compute Reservations & Sessions */}
      <div className="panel">
        <div className="panel-header">
          <h3>Compute Sessions</h3>
          <Link to="/book-compute" className="btn btn-primary">
            <Terminal size={14} /> Reserve Compute
          </Link>
        </div>

        {sessions.length === 0 ? (
          <p style={{ color: "var(--muted)", margin: 0 }}>
            No compute sessions yet. Reserve a GPU server or IoT cluster to start.
          </p>
        ) : (
          sessions.map((s) => (
            <div key={s.id} style={{ border: "1px solid var(--border)", borderRadius: 7, padding: 14, marginBottom: 12, background: "var(--surface-subtle)" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 10 }}>
                <div>
                  <div style={{ fontWeight: 600, fontSize: "0.95rem" }}>
                    {s.reservation.resource.name}{" "}
                    <span style={{ fontWeight: 400, color: "var(--muted)", fontSize: "0.84rem" }}>
                      &bull; {s.reservation.image?.name} ({s.reservation.image?.version})
                    </span>
                  </div>
                  <div className="mono" style={{ color: "var(--muted)", marginTop: 2 }}>
                    {new Date(s.reservation.startAt).toLocaleString()} &rarr; {new Date(s.reservation.endAt).toLocaleString()} &bull; Frozen {s.reservation.frozenHours}h
                  </div>
                </div>
                <span className={`status-tag ${
                  s.status === "RUNNING" ? "tag-ok" :
                  s.status === "FAULT_INTERRUPTED" ? "tag-bad" :
                  s.status === "PENDING" ? "tag-info" : "tag-neutral"
                }`}>
                  {s.status}
                </span>
              </div>

              {s.status === "PENDING" && s.reservation.status === "RESERVED" && (
                <div style={{ marginTop: 12, display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <button className="btn btn-primary" onClick={() => handleDeployNow(s.reservation.id)}>
                    <Play size={13} /> Deploy Container Now
                  </button>
                  <button className="btn btn-outline" onClick={() => handleCancel(s.reservation.id)}>
                    <Trash2 size={13} /> Cancel &amp; Refund
                  </button>
                </div>
              )}

              {s.status === "RUNNING" && (
                <div style={{ marginTop: 12 }}>
                  <div className="ssh-box" style={{ marginBottom: 10 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 6 }}>
                      <span style={{ color: "#a1a1aa" }}>CONTAINER <strong style={{ color: "#10b981" }}>{s.containerId}</strong></span>
                      <div style={{ display: "flex", gap: 6 }}>
                        <button
                          className="btn btn-outline"
                          style={{ padding: "4px 9px", fontSize: "0.76rem", background: "#18181b", color: "#fafafa", borderColor: "#3f3f46" }}
                          onClick={() => copySsh(s)}
                        >
                          {copiedId === s.id ? <Check size={13} /> : <Copy size={13} />}
                          {copiedId === s.id ? "Copied" : "Copy SSH"}
                        </button>
                        {s.webUrl && (
                          <a
                            href={s.webUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="btn btn-outline"
                            style={{ padding: "4px 9px", fontSize: "0.76rem", background: "#18181b", color: "#fafafa", borderColor: "#3f3f46" }}
                          >
                            <ExternalLink size={13} /> Web IDE
                          </a>
                        )}
                      </div>
                    </div>
                    <div>$ ssh {s.sshUsername}@{s.sshHost} &nbsp;# password: {s.sshPassword}</div>
                  </div>

                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                    <span className="mono" style={{ color: "var(--muted)", marginRight: 4 }}>
                      Monitoring Test:
                      <InfoHint text="Simulates the IT monitoring agent. Overheating ≥ 85°C for 5+ min, OOM, or crashes cleanly stop the container and generate an error report." />
                    </span>
                    <button className="btn btn-outline" onClick={() => simulateTelemetry(s.id, "normal")}>
                      <Activity size={13} /> Normal Pulse
                    </button>
                    <button className="btn btn-warn" onClick={() => simulateTelemetry(s.id, "overheat5m")}>
                      <Flame size={13} /> &gt;5m Overheat
                    </button>
                    <button className="btn btn-danger" onClick={() => simulateTelemetry(s.id, "oom")}>
                      OOM Fault
                    </button>
                    <button className="btn btn-danger" onClick={() => simulateTelemetry(s.id, "crash")}>
                      Crash Fault
                    </button>
                    <button className="btn btn-primary" style={{ marginLeft: "auto" }} onClick={() => handleComplete(s.id)}>
                      Stop &amp; Release Node
                    </button>
                  </div>
                </div>
              )}

              {s.errorLog && <pre className="log-box">{s.errorLog}</pre>}
            </div>
          ))
        )}
      </div>

      {/* Equipment QR Passes + Quota Ledger */}
      <div className="grid-2">
        <div className="panel">
          <div className="panel-header">
            <h3>Smart Locker QR Passes</h3>
            <Link to="/book-equipment" className="btn btn-outline">
              <Box size={13} /> Reserve Kit
            </Link>
          </div>
          {loans.length === 0 ? (
            <p style={{ color: "var(--muted)", margin: 0 }}>No equipment loans reserved.</p>
          ) : (
            loans.map((loan) => (
              <div key={loan.id} style={{ display: "flex", gap: 14, alignItems: "center", padding: 11, border: "1px solid var(--border)", borderRadius: 7, marginBottom: 10 }}>
                <div style={{ padding: 5, background: "#fff", border: "1px solid var(--border)", borderRadius: 5 }}>
                  <QRCodeSVG value={loan.qrToken} size={68} />
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: "0.9rem" }}>{loan.reservation.resource.name}</div>
                  <div className="mono" style={{ fontWeight: 600, color: "var(--ink)" }}>{loan.qrToken}</div>
                  <div style={{ fontSize: "0.78rem", color: "var(--muted)", margin: "2px 0 6px 0" }}>
                    Door #{loan.reservation.resource.lockerDoorId} &bull; Due {new Date(loan.dueAt).toLocaleString()}
                  </div>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    {loan.returnedAt ? (
                      <span className="status-tag tag-ok">Returned</span>
                    ) : loan.checkoutAt ? (
                      <span className="status-tag tag-info">Countdown Running</span>
                    ) : (
                      <span className="status-tag tag-warn">Ready at Locker</span>
                    )}
                    {loan.penaltyApplied && (
                      <span className="status-tag tag-bad">Penalty -{loan.penaltyHours}h</span>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="panel">
          <div className="panel-header">
            <h3>Quota Ledger</h3>
          </div>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Event</th>
                  <th>Delta</th>
                  <th>Note</th>
                </tr>
              </thead>
              <tbody>
                {quotas.map((q) => (
                  <tr key={q.id}>
                    <td><span className="status-tag tag-neutral">{q.reason}</span></td>
                    <td className="mono" style={{ fontWeight: 600, color: q.deltaHours >= 0 ? "var(--success)" : "var(--danger)" }}>
                      {q.deltaHours > 0 ? `+${q.deltaHours}` : q.deltaHours}h
                    </td>
                    <td style={{ fontSize: "0.81rem", color: "var(--ink-secondary)" }}>{q.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AppShell>
  );
};
