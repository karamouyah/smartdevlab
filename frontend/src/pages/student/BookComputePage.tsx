import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Calendar, CheckCircle2, Clock, Cpu, Layers } from "lucide-react";
import { api } from "../../api";
import { AppShell } from "../../components/AppShell";
import { InfoHint } from "../../components/InfoHint";
import { useAuth } from "../../context/AuthContext";
import type { Resource, SoftwareImage } from "../../types";

function toLocalInputValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export const BookComputePage: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();
  const [nodes, setNodes] = useState<Resource[]>([]);
  const [images, setImages] = useState<SoftwareImage[]>([]);
  const [typeFilter, setTypeFilter] = useState<"ALL" | "GPU" | "IOT">("ALL");
  const [resourceId, setResourceId] = useState("");
  const [imageId, setImageId] = useState("");
  const [startPreset, setStartPreset] = useState<"now" | "30m" | "1h" | "tomorrow" | "custom">("now");
  const [startLocal, setStartLocal] = useState(() => toLocalInputValue(new Date()));
  const [durationHours, setDurationHours] = useState(2);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      const [resList, imgList] = await Promise.all([api.listResources("COMPUTE"), api.listImages(false)]);
      setNodes(resList);
      setImages(imgList);
      const firstReady = resList.find((n) => n.status === "AVAILABLE") ?? resList.find((n) => n.status !== "MAINTENANCE");
      if (firstReady) setResourceId(firstReady.id);
      if (imgList[0]) setImageId(imgList[0].id);
    })();
  }, []);

  const applyStartPreset = (preset: "now" | "30m" | "1h" | "tomorrow") => {
    setStartPreset(preset);
    const d = new Date();
    if (preset === "30m") d.setMinutes(d.getMinutes() + 30);
    if (preset === "1h") d.setHours(d.getHours() + 1);
    if (preset === "tomorrow") {
      d.setDate(d.getDate() + 1);
      d.setHours(9, 0, 0, 0);
    }
    setStartLocal(toLocalInputValue(d));
  };

  const filteredNodes = useMemo(() => {
    if (typeFilter === "GPU") return nodes.filter((n) => n.hardwareType.toLowerCase().includes("gpu"));
    if (typeFilter === "IOT") return nodes.filter((n) => n.hardwareType.toLowerCase().includes("iot"));
    return nodes;
  }, [nodes, typeFilter]);

  const startDate = useMemo(() => {
    if (startPreset === "now") return new Date();
    const parsed = new Date(startLocal);
    return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
  }, [startPreset, startLocal]);

  const endDate = useMemo(
    () => new Date(startDate.getTime() + durationHours * 3_600_000),
    [startDate, durationHours]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const finalStart = startPreset === "now" ? new Date() : startDate;
    const finalEnd = new Date(finalStart.getTime() + durationHours * 3_600_000);
    try {
      await api.reserveCompute(resourceId, imageId, finalStart.toISOString(), finalEnd.toISOString());
      await refreshUser();
      navigate("/student");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const selectedNode = nodes.find((n) => n.id === resourceId);
  const selectedImage = images.find((i) => i.id === imageId);
  const remainingAfter = (user?.hourQuota ?? 0) - durationHours;

  return (
    <AppShell
      title="Book a Compute Server"
      subtitle="Pick a server, choose your software environment, and pick when you want to work"
    >
      {user?.blocked && (
        <div className="alert alert-error">
          Your account is currently blocked because of an overdue equipment loan. Return it at the Smart Locker to book again.
        </div>
      )}
      {error && <div className="alert alert-error">{error}</div>}

      <form onSubmit={handleSubmit} className="grid-checkout">
        <div>
          {/* Step 1: Hardware */}
          <div className="panel">
            <div className="panel-header">
              <h3><Cpu size={16} style={{ verticalAlign: "text-bottom" }} /> Step 1 &mdash; Choose Hardware</h3>
            </div>

            <div className="chip-group">
              <button type="button" className={`chip-btn ${typeFilter === "ALL" ? "active" : ""}`} onClick={() => setTypeFilter("ALL")}>
                All Servers ({nodes.length})
              </button>
              <button type="button" className={`chip-btn ${typeFilter === "GPU" ? "active" : ""}`} onClick={() => setTypeFilter("GPU")}>
                GPU AI Nodes
              </button>
              <button type="button" className={`chip-btn ${typeFilter === "IOT" ? "active" : ""}`} onClick={() => setTypeFilter("IOT")}>
                IoT Testbeds
              </button>
            </div>

            <div className="select-list">
              {filteredNodes.map((n) => {
                const isMaint = n.status === "MAINTENANCE";
                const statusText = n.status === "AVAILABLE" ? "Ready Now" : n.status === "MAINTENANCE" ? "Maintenance (Offline)" : "In Use Right Now";
                return (
                  <button
                    type="button"
                    key={n.id}
                    disabled={isMaint}
                    onClick={() => !isMaint && setResourceId(n.id)}
                    className={`select-row ${resourceId === n.id ? "selected" : ""} ${isMaint ? "disabled" : ""}`}
                  >
                    <div>
                      <div style={{ fontWeight: 600 }}>{n.name}</div>
                      <div style={{ fontSize: "0.8rem", color: "var(--muted)" }}>{n.hardwareType} &bull; {n.specs}</div>
                    </div>
                    <span className={`status-tag ${n.status === "AVAILABLE" ? "tag-ok" : isMaint ? "tag-bad" : "tag-warn"}`}>
                      <span className={`dot ${n.status === "AVAILABLE" ? "dot-green" : isMaint ? "dot-red" : "dot-amber"}`} />
                      {statusText}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 2: Software Environment */}
          <div className="panel">
            <div className="panel-header">
              <h3><Layers size={16} style={{ verticalAlign: "text-bottom" }} /> Step 2 &mdash; Choose Software Environment</h3>
            </div>
            <div className="select-list">
              {images.map((img) => (
                <button
                  type="button"
                  key={img.id}
                  onClick={() => setImageId(img.id)}
                  className={`select-row ${imageId === img.id ? "selected" : ""}`}
                >
                  <div>
                    <div style={{ fontWeight: 600 }}>
                      {img.name} <span style={{ color: "var(--muted)", fontWeight: 400 }}>v{img.version}</span>
                    </div>
                    <div style={{ fontSize: "0.79rem", color: "var(--muted)" }}>{img.osBase}</div>
                  </div>
                  {imageId === img.id && (
                    <span className="status-tag tag-ok">
                      <CheckCircle2 size={12} /> Selected
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Step 3: When & How Long */}
          <div className="panel">
            <div className="panel-header">
              <h3><Calendar size={16} style={{ verticalAlign: "text-bottom" }} /> Step 3 &mdash; Pick Start Time &amp; Duration</h3>
            </div>

            <label className="label">When do you want to start?</label>
            <div className="chip-group">
              <button type="button" className={`chip-btn ${startPreset === "now" ? "active" : ""}`} onClick={() => applyStartPreset("now")}>
                Start Immediately
              </button>
              <button type="button" className={`chip-btn ${startPreset === "30m" ? "active" : ""}`} onClick={() => applyStartPreset("30m")}>
                In 30 minutes
              </button>
              <button type="button" className={`chip-btn ${startPreset === "1h" ? "active" : ""}`} onClick={() => applyStartPreset("1h")}>
                In 1 hour
              </button>
              <button type="button" className={`chip-btn ${startPreset === "tomorrow" ? "active" : ""}`} onClick={() => applyStartPreset("tomorrow")}>
                Tomorrow 09:00
              </button>
              <button type="button" className={`chip-btn ${startPreset === "custom" ? "active" : ""}`} onClick={() => setStartPreset("custom")}>
                Custom Date/Time
              </button>
            </div>

            {startPreset === "custom" && (
              <div style={{ maxWidth: 280 }}>
                <label className="label">Choose Date &amp; Time</label>
                <input
                  type="datetime-local"
                  value={startLocal}
                  onChange={(e) => setStartLocal(e.target.value)}
                  required
                />
              </div>
            )}

            <label className="label">How long do you need it?</label>
            <div className="chip-group">
              {[1, 2, 4, 6, 8].map((h) => (
                <button
                  type="button"
                  key={h}
                  className={`chip-btn ${durationHours === h ? "active" : ""}`}
                  onClick={() => setDurationHours(h)}
                >
                  {h} {h === 1 ? "hour" : "hours"}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Friendly Booking Summary Ticket */}
        <div className="panel summary-sticky">
          <div className="panel-header">
            <h3><Clock size={16} style={{ verticalAlign: "text-bottom" }} /> Your Booking Summary</h3>
          </div>

          <div style={{ fontSize: "0.86rem", color: "var(--ink-secondary)", marginBottom: 14, background: "var(--surface-subtle)", padding: 12, borderRadius: 7, border: "1px solid var(--border)" }}>
            You are reserving <strong>{selectedNode?.name ?? "a server"}</strong> with{" "}
            <strong>{selectedImage?.name ?? "an OS image"}</strong> for <strong>{durationHours}h</strong>.
          </div>

          <div style={{ fontSize: "0.84rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
              <span style={{ color: "var(--muted)" }}>Starts</span>
              <strong>{startPreset === "now" ? "Right away" : startDate.toLocaleString()}</strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
              <span style={{ color: "var(--muted)" }}>Ends</span>
              <strong>{endDate.toLocaleString()}</strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
              <span style={{ color: "var(--muted)" }}>
                Hours Frozen
                <InfoHint text="Hours are reserved on your account now. If you cancel before starting, you get all hours back." />
              </span>
              <strong className="mono">{durationHours.toFixed(1)}h</strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", paddingTop: 10, borderTop: "1px solid var(--border)", marginBottom: 16 }}>
              <span style={{ color: "var(--muted)" }}>Remaining Balance</span>
              <strong className="mono" style={{ color: remainingAfter >= 0 ? "var(--success)" : "var(--danger)" }}>
                {remainingAfter.toFixed(1)}h
              </strong>
            </div>
          </div>

          {remainingAfter < 0 && (
            <div className="alert alert-error" style={{ fontSize: "0.8rem" }}>
              Not enough hours. Pick a shorter duration or ask a technician for project hours.
            </div>
          )}

          <button
            className="btn btn-primary"
            type="submit"
            style={{ width: "100%", justifyContent: "center", padding: "11px 14px", fontSize: "0.9rem" }}
            disabled={submitting || !resourceId || !imageId || remainingAfter < 0 || Boolean(user?.blocked)}
          >
            {submitting ? "Booking..." : "Confirm & Book Server"}
          </button>
        </div>
      </form>
    </AppShell>
  );
};
