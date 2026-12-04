import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../../api";
import { AppShell } from "../../components/AppShell";
import { InfoHint } from "../../components/InfoHint";
import { useAuth } from "../../context/AuthContext";
import type { Resource, SoftwareImage } from "../../types";

export const BookComputePage: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();
  const [nodes, setNodes] = useState<Resource[]>([]);
  const [images, setImages] = useState<SoftwareImage[]>([]);
  const [resourceId, setResourceId] = useState("");
  const [imageId, setImageId] = useState("");
  const [durationHours, setDurationHours] = useState(2);
  const [delayMinutes, setDelayMinutes] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      const [resList, imgList] = await Promise.all([api.listResources("COMPUTE"), api.listImages(false)]);
      setNodes(resList);
      setImages(imgList);
      const firstAvail = resList.find((n) => n.status !== "MAINTENANCE") ?? resList[0];
      if (firstAvail) setResourceId(firstAvail.id);
      if (imgList[0]) setImageId(imgList[0].id);
    })();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const start = new Date(Date.now() + delayMinutes * 60_000);
    const end = new Date(start.getTime() + durationHours * 3_600_000);
    try {
      await api.reserveCompute(resourceId, imageId, start.toISOString(), end.toISOString());
      await refreshUser();
      navigate("/student");
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const selectedNode = nodes.find((n) => n.id === resourceId);
  const selectedImage = images.find((i) => i.id === imageId);
  const remainingAfter = (user?.hourQuota ?? 0) - durationHours;

  return (
    <AppShell
      title="Reserve Compute Node"
      subtitle="Configure hardware node, pre-built OS image, and reservation time window"
    >
      {error && <div className="alert alert-error">{error}</div>}

      <form onSubmit={handleSubmit} className="grid-checkout">
        <div>
          <div className="panel">
            <div className="panel-header">
              <h3>1. Target Hardware Node</h3>
            </div>
            <div className="select-list">
              {nodes.map((n) => {
                const disabled = n.status === "MAINTENANCE";
                return (
                  <button
                    type="button"
                    key={n.id}
                    disabled={disabled}
                    onClick={() => !disabled && setResourceId(n.id)}
                    className={`select-row ${resourceId === n.id ? "selected" : ""} ${disabled ? "disabled" : ""}`}
                  >
                    <div>
                      <div style={{ fontWeight: 600 }}>{n.name}</div>
                      <div style={{ fontSize: "0.79rem", color: "var(--muted)" }}>{n.hardwareType} &bull; {n.specs}</div>
                    </div>
                    <span className={`status-tag ${
                      n.status === "AVAILABLE" ? "tag-ok" :
                      n.status === "MAINTENANCE" ? "tag-bad" : "tag-warn"
                    }`}>
                      <span className={`dot ${n.status === "AVAILABLE" ? "dot-green" : n.status === "MAINTENANCE" ? "dot-red" : "dot-amber"}`} />
                      {n.status}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="panel">
            <div className="panel-header">
              <h3>2. System Image</h3>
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
                    <div style={{ fontWeight: 600 }}>{img.name} <span style={{ color: "var(--muted)", fontWeight: 400 }}>({img.version})</span></div>
                    <div style={{ fontSize: "0.79rem", color: "var(--muted)" }}>{img.osBase}</div>
                  </div>
                  <span className="mono" style={{ color: "var(--muted)" }}>{img.dockerRef}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Sticky Checkout Summary Ticket */}
        <div className="panel" style={{ position: "sticky", top: 76 }}>
          <div className="panel-header">
            <h3>Reservation Summary</h3>
          </div>

          <label className="label">Start Offset (minutes from now)</label>
          <input type="number" min={0} max={1440} value={delayMinutes} onChange={(e) => setDelayMinutes(Number(e.target.value))} />

          <label className="label">Execution Duration (hours)</label>
          <input type="number" min={0.5} max={12} step={0.5} value={durationHours} onChange={(e) => setDurationHours(Number(e.target.value))} required />

          <div style={{ borderTop: "1px solid var(--border)", paddingTop: 12, marginTop: 4, fontSize: "0.84rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
              <span style={{ color: "var(--muted)" }}>Node</span>
              <strong>{selectedNode?.name ?? "—"}</strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
              <span style={{ color: "var(--muted)" }}>Image</span>
              <strong>{selectedImage?.name ?? "—"}</strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
              <span style={{ color: "var(--muted)" }}>
                Quota to Freeze
                <InfoHint text="Hours are frozen immediately on confirmation to reserve your slot. Cancelling before slot start refunds them." />
              </span>
              <strong className="mono">{durationHours.toFixed(2)}h</strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", paddingTop: 8, borderTop: "1px solid var(--border)", marginBottom: 14 }}>
              <span style={{ color: "var(--muted)" }}>Balance After</span>
              <strong className="mono" style={{ color: remainingAfter >= 0 ? "var(--success)" : "var(--danger)" }}>
                {remainingAfter.toFixed(2)}h
              </strong>
            </div>
          </div>

          <button
            className="btn btn-primary"
            type="submit"
            style={{ width: "100%", justifyContent: "center", padding: "10px 14px" }}
            disabled={!resourceId || !imageId || remainingAfter < 0}
          >
            Confirm Slot &amp; Freeze Hours
          </button>
        </div>
      </form>
    </AppShell>
  );
};
