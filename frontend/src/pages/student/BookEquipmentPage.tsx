import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Box, QrCode } from "lucide-react";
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

  return (
    <AppShell
      title="Reserve Mobile Equipment"
      subtitle="Book VR headsets or IoT sensor kits and obtain your Smart Locker QR unlock pass"
    >
      {error && <div className="alert alert-error">{error}</div>}
      <form onSubmit={handleSubmit}>
        <div className="card">
          <div className="card-header">
            <h3><Box size={17} style={{ verticalAlign: "text-bottom" }} /> 1. Choose Physical Equipment Kit</h3>
          </div>
          <div className="select-grid">
            {kits.map((k) => {
              const disabled = k.status === "MAINTENANCE";
              return (
                <button
                  type="button"
                  key={k.id}
                  disabled={disabled}
                  onClick={() => !disabled && setResourceId(k.id)}
                  className={`select-card ${resourceId === k.id ? "selected" : ""} ${disabled ? "disabled" : ""}`}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                    <strong>{k.name}</strong>
                    <span className={`badge ${
                      k.status === "AVAILABLE" ? "badge-ok" :
                      k.status === "MAINTENANCE" ? "badge-bad" : "badge-warn"
                    }`}>{k.status}</span>
                  </div>
                  <div style={{ fontSize: "0.8rem", color: "var(--primary)", fontWeight: 600 }}>
                    {k.hardwareType} &bull; Locker Door #{k.lockerDoorId}
                  </div>
                  <div style={{ fontSize: "0.82rem", color: "var(--muted)", marginTop: 4 }}>{k.specs}</div>
                </button>
              );
            })}
          </div>

          <div style={{ maxWidth: 280 }}>
            <label className="label">Loan Duration (hours)</label>
            <input type="number" min={1} max={48} value={loanHours} onChange={(e) => setLoanHours(Number(e.target.value))} required />
          </div>

          <button className="btn btn-primary" type="submit" disabled={!resourceId}>
            <QrCode size={16} /> Reserve &amp; Generate Locker QR Pass
          </button>
        </div>
      </form>
    </AppShell>
  );
};
