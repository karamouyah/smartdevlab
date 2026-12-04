import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { QrCode } from "lucide-react";
import { api } from "../../api";
import { AppShell } from "../../components/AppShell";
import type { Resource } from "../../types";

export const BookEquipmentPage: React.FC = () => {
  const navigate = useNavigate();
  const [kits, setKits] = useState<Resource[]>([]);
  const [resourceId, setResourceId] = useState("");
  const [loanHours, setLoanHours] = useState(4);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      const list = await api.listResources("EQUIPMENT");
      setKits(list);
      const firstAvail = list.find((k) => k.status !== "MAINTENANCE") ?? list[0];
      if (firstAvail) setResourceId(firstAvail.id);
    })();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const start = new Date();
    const end = new Date(start.getTime() + loanHours * 3_600_000);
    try {
      await api.reserveEquipment(resourceId, start.toISOString(), end.toISOString());
      navigate("/student");
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const selectedKit = kits.find((k) => k.id === resourceId);

  return (
    <AppShell
      title="Reserve Mobile Equipment"
      subtitle="Book VR headsets or IoT sensor kits and obtain your Smart Locker QR code"
    >
      {error && <div className="alert alert-error">{error}</div>}
      <form onSubmit={handleSubmit} className="grid-checkout">
        <div className="panel">
          <div className="panel-header">
            <h3>Hardware Kits &amp; Locker Bays</h3>
          </div>
          <div className="select-list">
            {kits.map((k) => {
              const disabled = k.status === "MAINTENANCE";
              return (
                <button
                  type="button"
                  key={k.id}
                  disabled={disabled}
                  onClick={() => !disabled && setResourceId(k.id)}
                  className={`select-row ${resourceId === k.id ? "selected" : ""} ${disabled ? "disabled" : ""}`}
                >
                  <div>
                    <div style={{ fontWeight: 600 }}>{k.name}</div>
                    <div style={{ fontSize: "0.79rem", color: "var(--muted)" }}>
                      {k.hardwareType} &bull; Door #{k.lockerDoorId} &bull; {k.specs}
                    </div>
                  </div>
                  <span className={`status-tag ${
                    k.status === "AVAILABLE" ? "tag-ok" :
                    k.status === "MAINTENANCE" ? "tag-bad" : "tag-warn"
                  }`}>
                    {k.status}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="panel" style={{ position: "sticky", top: 76 }}>
          <div className="panel-header">
            <h3>Loan Summary</h3>
          </div>
          <label className="label">Loan Duration (hours)</label>
          <input type="number" min={1} max={48} value={loanHours} onChange={(e) => setLoanHours(Number(e.target.value))} required />

          <div style={{ borderTop: "1px solid var(--border)", paddingTop: 12, marginBottom: 14, fontSize: "0.84rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
              <span style={{ color: "var(--muted)" }}>Equipment</span>
              <strong>{selectedKit?.name ?? "—"}</strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: "var(--muted)" }}>Locker Bay</span>
              <strong className="mono">#{selectedKit?.lockerDoorId ?? "—"}</strong>
            </div>
          </div>

          <button className="btn btn-primary" type="submit" disabled={!resourceId} style={{ width: "100%", justifyContent: "center", padding: "10px 14px" }}>
            <QrCode size={15} /> Issue Locker QR Pass
          </button>
        </div>
      </form>
    </AppShell>
  );
};
