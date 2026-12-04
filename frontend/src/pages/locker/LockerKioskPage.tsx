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
      setError("First select a locker bay below or type a QR code.");
      return;
    }
    setError(null);
    setMessage(null);
    try {
      if (action === "scan") {
        const res = await api.lockerScanQr(token);
        setMessage(`Door #${res.reservation.resource.lockerDoorId} is now OPEN! Take ${res.reservation.resource.name} and press "Close Door".`);
      } else if (action === "close") {
        const res = await api.lockerCloseDoor(token);
        setMessage(`Door locked! Your loan timer is running — please return before ${new Date(res.dueAt).toLocaleString()}.`);
      } else {
        const res = await api.lockerReturn(token);
        setMessage(`Thank you! ${res.reservation.resource.name} has been returned cleanly.`);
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
      setMessage(
        res.penalizedLoans > 0
          ? `Found ${res.penalizedLoans} overdue loan(s): student account blocked and penalty hours deducted.`
          : "All active loans are currently within their return deadline."
      );
      await loadLoans();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <AppShell
      title="Smart Locker Kiosk"
      subtitle="Touchscreen terminal to unlock locker doors with your QR code and confirm returns"
    >
      <div className="kiosk-header">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
          <div>
            <div style={{ fontSize: "1.02rem", fontWeight: 600 }}>Smart Locker Cabinet #1</div>
            <div style={{ fontSize: "0.8rem", color: "#a1a1aa" }}>
              Pick a bay below or scan your QR pass &bull; Follow the highlighted step
            </div>
          </div>
          <button className="btn btn-warn" onClick={checkOverdue}>
            <AlertTriangle size={14} /> Check Late Returns
          </button>
        </div>

        <div className="stepper">
          <div className={`step-pill ${activeStep === 1 ? "active" : ""}`}><strong>1. Scan QR</strong><br />Unlock locker door</div>
          <div className={`step-pill ${activeStep === 2 ? "active" : ""}`}><strong>2. Take Kit</strong><br />Close locker door</div>
          <div className={`step-pill ${activeStep === 3 ? "active" : ""}`}><strong>3. In Use</strong><br />Countdown active</div>
          <div className={`step-pill ${activeStep === 4 ? "active" : ""}`}><strong>4. Returned</strong><br />All done!</div>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}

      <div className="panel">
        <div className="panel-header">
          <h3>
            <QrCode size={15} style={{ verticalAlign: "text-bottom" }} /> Locker Controls
            <InfoHint text="Click any locker bay card below to fill its QR code automatically, then press the active step button." />
          </h3>
          {selectedLoan && (
            <span className="status-tag tag-info">
              Selected: {selectedLoan.reservation.resource.name} (Door #{selectedLoan.reservation.resource.lockerDoorId})
            </span>
          )}
        </div>

        <label className="label">Your Reservation QR Code</label>
        <input
          className="mono"
          placeholder="Click 'Select This Bay' below or enter SDL-QR-..."
          value={qrToken}
          onChange={(e) => setQrToken(e.target.value)}
        />
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button
            className={`btn ${activeStep === 1 ? "btn-primary" : "btn-outline"}`}
            onClick={() => runAction("scan")}
          >
            <Unlock size={14} /> 1. Scan QR &amp; Unlock Door
          </button>
          <button
            className={`btn ${activeStep === 2 ? "btn-primary" : "btn-outline"}`}
            onClick={() => runAction("close")}
          >
            <DoorClosed size={14} /> 2. Close Door &amp; Start Loan
          </button>
          <button
            className={`btn ${activeStep === 3 ? "btn-accent" : "btn-outline"}`}
            onClick={() => runAction("return")}
          >
            <CheckCircle2 size={14} /> 3. Place Kit Back &amp; Validate Return
          </button>
        </div>
      </div>

      <div className="panel">
        <div className="panel-header">
          <h3>Tap a Locker Bay to Select</h3>
        </div>
        {loans.length === 0 ? (
          <p style={{ color: "var(--muted)", margin: 0 }}>No locker reservations yet. Borrow a VR or sensor kit from a student account first.</p>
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
                      <span className="status-tag tag-info">Checked Out</span>
                    ) : l.doorUnlocked ? (
                      <span className="status-tag tag-warn">Door Open</span>
                    ) : (
                      <span className="status-tag tag-warn">Ready for Pickup</span>
                    )}
                  </div>
                  <button
                    className={`btn ${isSelected ? "btn-primary" : "btn-outline"}`}
                    style={{ width: "100%", justifyContent: "center" }}
                    onClick={() => setQrToken(l.qrToken)}
                  >
                    {isSelected ? "Selected" : "Select This Bay"}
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
