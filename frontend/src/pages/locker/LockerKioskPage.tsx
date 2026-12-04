import React, { useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, DoorClosed, DoorOpen, Lock, QrCode, Unlock } from "lucide-react";
import { api } from "../../api";
import { AppShell } from "../../components/AppShell";
import { InfoHint } from "../../components/InfoHint";
import type { EquipmentLoan } from "../../types";

export const LockerKioskPage: React.FC = () => {
  const [qrToken, setQrToken] = useState("");
  const [loans, setLoans] = useState<EquipmentLoan[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadLoans = async () => {
    try {
      setLoans(await api.lockerLoans());
    } catch (err) {
      setError((err as Error).message);
    }
  };

  useEffect(() => {
    void loadLoans();
  }, []);

  const selectedLoan = loans.find((l) => l.qrToken.toLowerCase() === qrToken.trim().toLowerCase()) ?? null;

  const activeStep = !selectedLoan
    ? 1
    : selectedLoan.returnedAt
      ? 4
      : selectedLoan.checkoutAt
        ? 3
        : selectedLoan.doorUnlocked
          ? 2
          : 1;

  const runAction = async (action: "scan" | "close" | "return") => {
    const token = qrToken.trim();
    if (!token) {
      setError("Enter or select a QR token first.");
      return;
    }
    setError(null);
    setMessage(null);
    try {
      if (action === "scan") {
        const res = await api.lockerScanQr(token);
        setMessage(`Door #${res.reservation.resource.lockerDoorId} unlocked. Retrieve ${res.reservation.resource.name} and close door.`);
      } else if (action === "close") {
        const res = await api.lockerCloseDoor(token);
        setMessage(`Door locked. Loan countdown started (due ${new Date(res.dueAt).toLocaleString()}).`);
      } else {
        const res = await api.lockerReturn(token);
        setMessage(`Return confirmed for ${res.reservation.resource.name}. Equipment restored to AVAILABLE.`);
      }
      await loadLoans();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const checkOverdue = async () => {
    setError(null);
    try {
      const res = await api.lockerCheckOverdue();
      setMessage(`Overdue scan finished: ${res.penalizedLoans} loan(s) penalized.`);
      await loadLoans();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <AppShell
      title="Smart Locker Terminal"
      subtitle="Cabinet touchscreen for QR checkout, door lock verification, and equipment return"
    >
      <div className="kiosk-header">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
          <div>
            <div style={{ fontSize: "1rem", fontWeight: 600 }}>Cabinet #1 &bull; Doors #101&ndash;#202</div>
            <div style={{ fontSize: "0.8rem", color: "#a1a1aa" }}>
              Scan phone QR pass to unlock bay &bull; Validate return on screen when placing hardware back
            </div>
          </div>
          <button className="btn btn-warn" onClick={checkOverdue}>
            <AlertTriangle size={14} /> Run Overdue Check
          </button>
        </div>

        <div className="stepper">
          <div className={`step-pill ${activeStep === 1 ? "active" : ""}`}><strong>1. Scan QR</strong><br />Verify token</div>
          <div className={`step-pill ${activeStep === 2 ? "active" : ""}`}><strong>2. Door Open</strong><br />Retrieve kit</div>
          <div className={`step-pill ${activeStep === 3 ? "active" : ""}`}><strong>3. Countdown</strong><br />Door locked</div>
          <div className={`step-pill ${activeStep === 4 ? "active" : ""}`}><strong>4. Returned</strong><br />Loan closed</div>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}

      <div className="panel">
        <div className="panel-header">
          <h3>
            <QrCode size={15} style={{ verticalAlign: "text-bottom" }} /> QR Scanner
            <InfoHint text="Step 1 unlocks the bay, Step 2 closes the door and starts the loan timer, Step 3 validates equipment return." />
          </h3>
        </div>
        <label className="label">QR Token</label>
        <input
          className="mono"
          placeholder="SDL-QR-XXXXXXXX"
          value={qrToken}
          onChange={(e) => setQrToken(e.target.value)}
        />
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button className="btn btn-primary" onClick={() => runAction("scan")}>
            <Unlock size={14} /> 1. Scan QR &amp; Unlock
          </button>
          <button className="btn btn-outline" onClick={() => runAction("close")}>
            <DoorClosed size={14} /> 2. Close Door
          </button>
          <button className="btn btn-accent" onClick={() => runAction("return")}>
            <CheckCircle2 size={14} /> 3. Validate Return
          </button>
        </div>
      </div>

      <div className="panel">
        <div className="panel-header">
          <h3>Locker Compartments</h3>
        </div>
        {loans.length === 0 ? (
          <p style={{ color: "var(--muted)", margin: 0 }}>No equipment reservations yet.</p>
        ) : (
          <div className="bay-grid">
            {loans.map((l) => {
              const isSelected = l.qrToken === qrToken;
              return (
                <div key={l.id} className={`bay-card ${isSelected ? "selected" : ""}`}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                    <strong className="mono">DOOR #{l.reservation.resource.lockerDoorId}</strong>
                    {l.doorUnlocked ? <DoorOpen size={16} color="#d97706" /> : <Lock size={15} color="#71717a" />}
                  </div>
                  <div style={{ fontWeight: 600, fontSize: "0.88rem" }}>{l.reservation.resource.name}</div>
                  <div style={{ fontSize: "0.78rem", color: "var(--muted)", marginBottom: 6 }}>{l.reservation.studentName}</div>
                  <div className="mono" style={{ marginBottom: 8 }}>{l.qrToken}</div>
                  <div style={{ marginBottom: 10 }}>
                    {l.returnedAt ? (
                      <span className="status-tag tag-ok">Returned</span>
                    ) : l.checkoutAt ? (
                      <span className="status-tag tag-info">In Loan</span>
                    ) : l.doorUnlocked ? (
                      <span className="status-tag tag-warn">Unlocked</span>
                    ) : (
                      <span className="status-tag tag-warn">Ready</span>
                    )}
                  </div>
                  <button className="btn btn-outline" style={{ width: "100%", justifyContent: "center" }} onClick={() => setQrToken(l.qrToken)}>
                    Select QR
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
};
