import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Box, CheckCircle2, QrCode } from "lucide-react";
import { api } from "../../api";
import { AppShell } from "../../components/AppShell";
import { useAuth } from "../../context/AuthContext";
import type { Resource } from "../../types";

export const BookEquipmentPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [kits, setKits] = useState<Resource[]>([]);
  const [filter, setFilter] = useState<"ALL" | "VR" | "IOT">("ALL");
  const [resourceId, setResourceId] = useState("");
  const [loanHours, setLoanHours] = useState(4);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      const list = await api.listResources("EQUIPMENT");
      setKits(list);
      const firstReady = list.find((k) => k.status === "AVAILABLE") ?? list.find((k) => k.status !== "MAINTENANCE");
      if (firstReady) setResourceId(firstReady.id);
    })();
  }, []);

  const filteredKits = useMemo(() => {
    if (filter === "VR") return kits.filter((k) => k.hardwareType.toLowerCase().includes("vr"));
    if (filter === "IOT") return kits.filter((k) => k.hardwareType.toLowerCase().includes("iot"));
    return kits;
  }, [kits, filter]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const start = new Date();
    const end = new Date(start.getTime() + loanHours * 3_600_000);
    try {
      await api.reserveEquipment(resourceId, start.toISOString(), end.toISOString());
      navigate("/student");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const selectedKit = kits.find((k) => k.id === resourceId);
  const duePreview = new Date(Date.now() + loanHours * 3_600_000);

  return (
    <AppShell
      title="Borrow Lab Equipment"
      subtitle="Reserve a VR headset or IoT sensor kit and get your QR code to open the Smart Locker"
    >
      {user?.blocked && (
        <div className="alert alert-error">
          Your account is currently blocked due to an overdue item. Return it at the Smart Locker before borrowing more equipment.
        </div>
      )}
      {error && <div className="alert alert-error">{error}</div>}

      <form onSubmit={handleSubmit} className="grid-checkout">
        <div className="panel">
          <div className="panel-header">
            <h3><Box size={16} style={{ verticalAlign: "text-bottom" }} /> Step 1 &mdash; Pick Equipment Kit</h3>
          </div>

          <div className="chip-group">
            <button type="button" className={`chip-btn ${filter === "ALL" ? "active" : ""}`} onClick={() => setFilter("ALL")}>
              All Equipment ({kits.length})
            </button>
            <button type="button" className={`chip-btn ${filter === "VR" ? "active" : ""}`} onClick={() => setFilter("VR")}>
              VR Headsets
            </button>
            <button type="button" className={`chip-btn ${filter === "IOT" ? "active" : ""}`} onClick={() => setFilter("IOT")}>
              IoT Sensor Kits
            </button>
          </div>

          <div className="select-list">
            {filteredKits.map((k) => {
              const unavailable = k.status !== "AVAILABLE";
              const statusText = k.status === "AVAILABLE" ? "Ready in Locker" : k.status === "MAINTENANCE" ? "Maintenance" : "Checked Out";
              return (
                <button
                  type="button"
                  key={k.id}
                  disabled={unavailable}
                  onClick={() => !unavailable && setResourceId(k.id)}
                  className={`select-row ${resourceId === k.id ? "selected" : ""} ${unavailable ? "disabled" : ""}`}
                >
                  <div>
                    <div style={{ fontWeight: 600 }}>{k.name}</div>
                    <div style={{ fontSize: "0.79rem", color: "var(--muted)" }}>
                      {k.hardwareType} &bull; Locker Bay #{k.lockerDoorId} &bull; {k.specs}
                    </div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    {resourceId === k.id && !unavailable && (
                      <span className="status-tag tag-ok"><CheckCircle2 size={12} /> Selected</span>
                    )}
                    <span className={`status-tag ${k.status === "AVAILABLE" ? "tag-ok" : k.status === "MAINTENANCE" ? "tag-bad" : "tag-warn"}`}>
                      {statusText}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="panel summary-sticky">
          <div className="panel-header">
            <h3>Step 2 &mdash; Loan Duration &amp; Pickup</h3>
          </div>

          <label className="label">How long do you want to borrow it?</label>
          <div className="chip-group">
            {[
              { label: "2 hours", val: 2 },
              { label: "4 hours", val: 4 },
              { label: "1 day", val: 24 },
              { label: "2 days", val: 48 },
            ].map((opt) => (
              <button
                type="button"
                key={opt.val}
                className={`chip-btn ${loanHours === opt.val ? "active" : ""}`}
                onClick={() => setLoanHours(opt.val)}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div style={{ background: "var(--surface-subtle)", border: "1px solid var(--border)", borderRadius: 7, padding: 12, fontSize: "0.84rem", marginBottom: 14 }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
              <span style={{ color: "var(--muted)" }}>Equipment</span>
              <strong>{selectedKit?.name ?? "Choose a kit"}</strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
              <span style={{ color: "var(--muted)" }}>Pickup Locker</span>
              <strong className="mono">Door #{selectedKit?.lockerDoorId ?? "—"}</strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: "var(--muted)" }}>Return Deadline</span>
              <strong>{duePreview.toLocaleString()}</strong>
            </div>
          </div>

          <button
            className="btn btn-primary"
            type="submit"
            disabled={submitting || !resourceId || Boolean(user?.blocked)}
            style={{ width: "100%", justifyContent: "center", padding: "11px 14px", fontSize: "0.9rem" }}
          >
            <QrCode size={15} /> {submitting ? "Generating QR..." : "Reserve & Get QR Code"}
          </button>
        </div>
      </form>
    </AppShell>
  );
};
