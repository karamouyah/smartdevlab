import React, { useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, DoorClosed, DoorOpen, Lock, QrCode, Unlock } from "lucide-react";
import { api } from "../../api";
import { AppShell } from "../../components/AppShell";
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
      setError("Scan or select a reservation QR token first.");
      return;
    }
    setError(null);
    setMessage(null);
    try {
      if (action === "scan") {
        const res = await api.lockerScanQr(token);
        setMessage(`Locker Door #${res.reservation.resource.lockerDoorId} UNLOCKED. Retrieve ${res.reservation.resource.name} and close the door.`);
      } else if (action === "close") {
        const res = await api.lockerCloseDoor(token);
        setMessage(`Door locked. Loan countdown started! Return before ${new Date(res.dueAt).toLocaleString()}.`);
      } else {
        const res = await api.lockerReturn(token);
        setMessage(`Return validated on locker screen for ${res.reservation.resource.name}. Equipment is now AVAILABLE.`);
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
      setMessage(`Overdue scan finished: ${res.penalizedLoans} loan(s) flagged with quota penalties.`);
      await loadLoans();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <AppShell
      title="Smart Locker Kiosk Terminal"
      subtitle="Cabinet touchscreen interface for QR unlock, loan countdown activation, and equipment return validation"
    >
      <div className="kiosk-banner">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
          <div>
            <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>Laboratory Smart Locker Cabinet #1</div>
            <div style={{ fontSize: "0.84rem", color: "#94a3b8" }}>
              Scan phone QR code to unlock assigned compartment &bull; Validate return on screen after placing equipment back
            </div>
          </div>
          <button className="btn btn-warn" onClick={checkOverdue}>
            <AlertTriangle size={15} /> Run Overdue Penalty Check
          </button>
        </div>

        <div className="stepper">
          <div className={`step-pill ${activeStep === 1 ? "active" : ""}`}><strong>1. Scan QR Code</strong><br />Verify student booking</div>
          <div className={`step-pill ${activeStep === 2 ? "active" : ""}`}><strong>2. Door Unlocked</strong><br />Retrieve hardware kit</div>
          <div className={`step-pill ${activeStep === 3 ? "active" : ""}`}><strong>3. Countdown Active</strong><br />Door closed &amp; locked</div>
          <div className={`step-pill ${activeStep === 4 ? "active" : ""}`}><strong>4. Return Validated</strong><br />Loan closed cleanly</div>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}

      <div className="card">
        <div className="card-header">
          <h3><QrCode size={17} style={{ verticalAlign: "text-bottom" }} /> QR Scanner Input</h3>
        </div>
        <label className="label">Scanned QR Token</label>
        <input
          className="mono"
          placeholder="Enter or click 'Select' on a reservation below (e.g. SDL-QR-XXXXXXXX)"
          value={qrToken}
          onChange={(e) => setQrToken(e.target.value)}
        />
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button className="btn btn-primary" onClick={() => runAction("scan")}>
            <Unlock size={15} /> 1. Scan QR &amp; Unlock Door
          </button>
          <button className="btn btn-outline" onClick={() => runAction("close")}>
            <DoorClosed size={15} /> 2. Close Door (Start Countdown)
          </button>
          <button className="btn btn-primary" onClick={() => runAction("return")}>
            <CheckCircle2 size={15} /> 3. Validate Return on Screen
          </button>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h3>Locker Bays &amp; Active Equipment Loans</h3>
        </div>
        {loans.length === 0 ? (
          <p style={{ color: "var(--muted)", margin: 0 }}>
            No physical equipment reservations yet. Reserve a VR headset or IoT sensor kit from a Student account to generate a QR token.
          </p>
        ) : (
          <div className="locker-bay-grid">
            {loans.map((l) => {
              const isSelected = l.qrToken === qrToken;
              return (
                <div
                  key={l.id}
                  className="locker-bay"
                  style={{
                    borderColor: isSelected ? "var(--primary)" : "var(--border)",
                    background: isSelected ? "#f0fdfa" : "#fff",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                    <strong>Door #{l.reservation.resource.lockerDoorId}</strong>
                    {l.doorUnlocked ? <DoorOpen size={18} color="#d97706" /> : <Lock size={16} color="#64748b" />}
                  </div>
                  <div style={{ fontWeight: 600, fontSize: "0.92rem" }}>{l.reservation.resource.name}</div>
                  <div style={{ fontSize: "0.8rem", color: "var(--muted)", marginBottom: 6 }}>{l.reservation.studentName}</div>
                  <div className="mono" style={{ color: "var(--primary)", marginBottom: 8 }}>{l.qrToken}</div>
                  <div style={{ marginBottom: 10 }}>
                    {l.returnedAt ? (
                      <span className="badge badge-ok">Returned</span>
                    ) : l.checkoutAt ? (
                      <span className="badge badge-info">Countdown Active</span>
                    ) : l.doorUnlocked ? (
                      <span className="badge badge-warn">Door Open</span>
                    ) : (
                      <span className="badge badge-warn">Ready for Pickup</span>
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
