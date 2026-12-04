import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Cpu, Layers, Terminal } from "lucide-react";
import { api } from "../../api";
import { AppShell } from "../../components/AppShell";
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

  const remainingAfter = (user?.hourQuota ?? 0) - durationHours;

  return (
    <AppShell
      title="Reserve Compute Node"
      subtitle="Select a GPU server or IoT cluster, choose a pre-configured environment image, and freeze quota hours"
    >
      {error && <div className="alert alert-error">{error}</div>}

      <form onSubmit={handleSubmit}>
        <div className="card">
          <div className="card-header">
            <h3><Cpu size={17} style={{ verticalAlign: "text-bottom" }} /> 1. Select Hardware Node / Cluster</h3>
          </div>
          <div className="select-grid">
            {nodes.map((n) => {
              const disabled = n.status === "MAINTENANCE";
              return (
                <button
                  type="button"
                  key={n.id}
                  disabled={disabled}
                  onClick={() => !disabled && setResourceId(n.id)}
                  className={`select-card ${resourceId === n.id ? "selected" : ""} ${disabled ? "disabled" : ""}`}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                    <strong>{n.name}</strong>
                    <span className={`badge ${
                      n.status === "AVAILABLE" ? "badge-ok" :
                      n.status === "MAINTENANCE" ? "badge-bad" : "badge-warn"
                    }`}>{n.status}</span>
                  </div>
                  <div style={{ fontSize: "0.8rem", color: "var(--primary)", fontWeight: 600 }}>{n.hardwareType}</div>
                  <div style={{ fontSize: "0.82rem", color: "var(--muted)", marginTop: 4 }}>{n.specs}</div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3><Layers size={17} style={{ verticalAlign: "text-bottom" }} /> 2. Choose Pre-Configured System Image</h3>
          </div>
          <div className="select-grid">
            {images.map((img) => (
              <button
                type="button"
                key={img.id}
                onClick={() => setImageId(img.id)}
                className={`select-card ${imageId === img.id ? "selected" : ""}`}
              >
                <div style={{ fontWeight: 700 }}>{img.name}</div>
                <div style={{ fontSize: "0.82rem", color: "var(--muted)", marginTop: 2 }}>
                  {img.version} &bull; {img.osBase}
                </div>
                <div className="mono" style={{ marginTop: 6, color: "var(--primary)" }}>{img.dockerRef}</div>
              </button>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3><Terminal size={17} style={{ verticalAlign: "text-bottom" }} /> 3. Schedule &amp; Quota Freeze</h3>
          </div>
          <div className="grid-2">
            <div>
              <label className="label">Start Offset (minutes from now; 0 = immediate)</label>
              <input type="number" min={0} max={1440} value={delayMinutes} onChange={(e) => setDelayMinutes(Number(e.target.value))} />
            </div>
            <div>
              <label className="label">Execution Duration (hours)</label>
              <input type="number" min={0.5} max={12} step={0.5} value={durationHours} onChange={(e) => setDurationHours(Number(e.target.value))} required />
            </div>
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12, paddingTop: 8 }}>
            <div style={{ fontSize: "0.9rem" }}>
              Hours to Freeze: <strong>{durationHours}h</strong> &nbsp;|&nbsp; Balance After Booking:{" "}
              <strong style={{ color: remainingAfter >= 0 ? "var(--success)" : "var(--danger)" }}>
                {remainingAfter.toFixed(2)}h
              </strong>
            </div>
            <button className="btn btn-primary" type="submit" disabled={!resourceId || !imageId || remainingAfter < 0}>
              Confirm Reservation &amp; Freeze Hours
            </button>
          </div>
        </div>
      </form>
    </AppShell>
  );
};
