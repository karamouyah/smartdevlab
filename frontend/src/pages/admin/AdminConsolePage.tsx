import React, { useEffect, useState } from "react";
import {
  Activity,
  Award,
  CheckCircle2,
  Cpu,
  HardDrive,
  Layers,
  ShieldAlert,
  Wrench,
} from "lucide-react";
import { api } from "../../api";
import { AppShell } from "../../components/AppShell";
import type { ResourceHealth, SoftwareImage, User } from "../../types";

export const AdminConsolePage: React.FC = () => {
  const [health, setHealth] = useState<ResourceHealth[]>([]);
  const [images, setImages] = useState<SoftwareImage[]>([]);
  const [students, setStudents] = useState<User[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [bonusHours, setBonusHours] = useState(15);
  const [bonusNote, setBonusNote] = useState("Final-year project (PFE) GPU allocation");

  const [imgName, setImgName] = useState("");
  const [imgVersion, setImgVersion] = useState("");
  const [imgOs, setImgOs] = useState("Ubuntu 24.04 LTS");
  const [imgDocker, setImgDocker] = useState("");

  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadAll = async () => {
    try {
      const [h, imgs, stus] = await Promise.all([
        api.adminHealth(),
        api.listImages(true),
        api.adminStudents(),
      ]);
      setHealth(h);
      setImages(imgs);
      setStudents(stus);
      if (!selectedStudentId && stus[0]) setSelectedStudentId(stus[0].id);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  useEffect(() => {
    void loadAll();
  }, []);

  const toggleIsolation = async (id: string, currentlyMaintenance: boolean) => {
    setError(null);
    try {
      await api.adminIsolateNode(id, !currentlyMaintenance);
      setMessage(currentlyMaintenance ? "Node restored to AVAILABLE pool." : "Node isolated for MAINTENANCE.");
      await loadAll();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleGrantBonus = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const updated = await api.adminGrantBonus(selectedStudentId, bonusHours, bonusNote);
      setMessage(`Allocated +${bonusHours}h to ${updated.fullName}. New balance: ${updated.hourQuota}h.`);
      await loadAll();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleCreateImage = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await api.adminCreateImage({
        name: imgName,
        version: imgVersion,
        osBase: imgOs,
        dockerRef: imgDocker,
      });
      setImgName("");
      setImgVersion("");
      setImgDocker("");
      setMessage("Software image added to catalog.");
      await loadAll();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleToggleImage = async (id: string, active: boolean) => {
    setError(null);
    try {
      await api.adminToggleImage(id, !active);
      await loadAll();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const availCount = health.filter((h) => h.resource.status === "AVAILABLE").length;
  const inUseCount = health.filter((h) => h.resource.status === "IN_USE").length;
  const maintCount = health.filter((h) => h.resource.status === "MAINTENANCE").length;
  const blockedCount = students.filter((s) => s.blocked).length;

  return (
    <AppShell
      title="Technician Supervision & Admin Console"
      subtitle="Monitor IT infrastructure health, isolate faulty nodes, manage software images, and reallocate hour quotas"
    >
      {error && <div className="alert alert-error">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}

      {/* KPI Cards */}
      <div className="grid-4" style={{ marginBottom: 18 }}>
        <div className="kpi-card">
          <div>
            <div className="kpi-label">Available Resources</div>
            <div className="kpi-value">{availCount}</div>
          </div>
          <div className="kpi-icon"><CheckCircle2 size={21} /></div>
        </div>
        <div className="kpi-card">
          <div>
            <div className="kpi-label">Active / In Use</div>
            <div className="kpi-value">{inUseCount}</div>
          </div>
          <div className="kpi-icon" style={{ background: "#eff6ff", color: "var(--accent)" }}><Activity size={21} /></div>
        </div>
        <div className="kpi-card">
          <div>
            <div className="kpi-label">In Maintenance</div>
            <div className="kpi-value">{maintCount}</div>
          </div>
          <div className="kpi-icon" style={{ background: "var(--warn-bg)", color: "var(--warn)" }}><Wrench size={21} /></div>
        </div>
        <div className="kpi-card">
          <div>
            <div className="kpi-label">Blocked Students</div>
            <div className="kpi-value">{blockedCount}</div>
          </div>
          <div className="kpi-icon" style={{ background: "var(--danger-bg)", color: "var(--danger)" }}><ShieldAlert size={21} /></div>
        </div>
      </div>

      {/* Infrastructure Health Table */}
      <div className="card">
        <div className="card-header">
          <h3><Cpu size={17} style={{ verticalAlign: "text-bottom" }} /> Infrastructure Health &amp; Node Isolation</h3>
          <button className="btn btn-outline" onClick={loadAll}>Refresh Telemetry</button>
        </div>
        <table>
          <thead>
            <tr>
              <th>Resource</th>
              <th>Type &amp; Specs</th>
              <th>Status</th>
              <th>Live CPU / Temp Telemetry</th>
              <th>Maintenance Control</th>
            </tr>
          </thead>
          <tbody>
            {health.map(({ resource, latestTelemetry }) => (
              <tr key={resource.id}>
                <td>
                  <strong>{resource.name}</strong>
                  {resource.lockerDoorId && (
                    <div style={{ fontSize: "0.78rem", color: "var(--muted)" }}>Locker #{resource.lockerDoorId}</div>
                  )}
                </td>
                <td>
                  <span className="badge badge-info">{resource.category}</span>{" "}
                  <span style={{ fontSize: "0.84rem" }}>{resource.specs}</span>
                </td>
                <td>
                  <span className={`badge ${
                    resource.status === "AVAILABLE" ? "badge-ok" :
                    resource.status === "MAINTENANCE" ? "badge-bad" : "badge-warn"
                  }`}>
                    {resource.status}
                  </span>
                </td>
                <td style={{ minWidth: 200 }}>
                  {latestTelemetry ? (
                    <div>
                      <div className="mono" style={{ display: "flex", justifyContent: "space-between" }}>
                        <span>CPU {latestTelemetry.cpuPct}%</span>
                        <span style={{ color: latestTelemetry.tempC >= 85 ? "var(--danger)" : "var(--ink)", fontWeight: 700 }}>
                          {latestTelemetry.tempC}°C
                        </span>
                      </div>
                      <div className="meter-track">
                        <div
                          className="meter-fill"
                          style={{
                            width: `${Math.min(100, latestTelemetry.cpuPct)}%`,
                            background: latestTelemetry.tempC >= 85 ? "var(--danger)" : "var(--primary)",
                          }}
                        />
                      </div>
                    </div>
                  ) : (
                    <span style={{ color: "var(--muted)", fontSize: "0.82rem" }}>No active telemetry</span>
                  )}
                </td>
                <td>
                  <button
                    className={`btn ${resource.status === "MAINTENANCE" ? "btn-primary" : "btn-danger"}`}
                    onClick={() => toggleIsolation(resource.id, resource.status === "MAINTENANCE")}
                  >
                    <Wrench size={14} />
                    {resource.status === "MAINTENANCE" ? "Restore Node" : "Isolate Node"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Quota Allocation + Image Catalog */}
      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <h3><Award size={17} style={{ verticalAlign: "text-bottom" }} /> Student Quotas &amp; Bonus Hours</h3>
          </div>
          <form onSubmit={handleGrantBonus}>
            <label className="label">Select Student</label>
            <select value={selectedStudentId} onChange={(e) => setSelectedStudentId(e.target.value)}>
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.fullName} ({s.email}) — {s.hourQuota}h {s.blocked ? "[BLOCKED]" : ""}
                </option>
              ))}
            </select>
            <div className="grid-2">
              <div>
                <label className="label">Additional Hours</label>
                <input type="number" min={1} max={200} value={bonusHours} onChange={(e) => setBonusHours(Number(e.target.value))} required />
              </div>
              <div>
                <label className="label">Justification</label>
                <input value={bonusNote} onChange={(e) => setBonusNote(e.target.value)} />
              </div>
            </div>
            <button className="btn btn-primary" type="submit">Allocate Bonus Hours</button>
          </form>

          <table style={{ marginTop: 16 }}>
            <thead>
              <tr>
                <th>Student</th>
                <th>Balance</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {students.map((s) => (
                <tr key={s.id}>
                  <td>
                    <strong>{s.fullName}</strong>
                    <div style={{ fontSize: "0.78rem", color: "var(--muted)" }}>{s.email}</div>
                  </td>
                  <td style={{ fontWeight: 700 }}>{s.hourQuota.toFixed(1)}h</td>
                  <td>
                    <span className={`badge ${s.blocked ? "badge-bad" : "badge-ok"}`}>
                      {s.blocked ? "Blocked" : "Active"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="card">
          <div className="card-header">
            <h3><Layers size={17} style={{ verticalAlign: "text-bottom" }} /> Software Image Catalog</h3>
          </div>
          <form onSubmit={handleCreateImage}>
            <div className="grid-2">
              <div>
                <label className="label">Image Name</label>
                <input placeholder="TensorFlow AI Studio" value={imgName} onChange={(e) => setImgName(e.target.value)} required />
              </div>
              <div>
                <label className="label">Version</label>
                <input placeholder="2.18-gpu" value={imgVersion} onChange={(e) => setImgVersion(e.target.value)} required />
              </div>
            </div>
            <div className="grid-2">
              <div>
                <label className="label">Base OS</label>
                <input value={imgOs} onChange={(e) => setImgOs(e.target.value)} required />
              </div>
              <div>
                <label className="label">Container Reference</label>
                <input placeholder="smartdevlab/tf:2.18" value={imgDocker} onChange={(e) => setImgDocker(e.target.value)} required />
              </div>
            </div>
            <button className="btn btn-primary" type="submit"><HardDrive size={15} /> Add Image to Catalog</button>
          </form>

          <table style={{ marginTop: 16 }}>
            <thead>
              <tr>
                <th>Image</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {images.map((img) => (
                <tr key={img.id}>
                  <td>
                    <strong>{img.name}</strong> ({img.version})
                    <div className="mono" style={{ color: "var(--muted)" }}>{img.dockerRef}</div>
                  </td>
                  <td>
                    <span className={`badge ${img.active ? "badge-ok" : "badge-bad"}`}>
                      {img.active ? "Active" : "Disabled"}
                    </span>
                  </td>
                  <td>
                    <button className="btn btn-outline" onClick={() => handleToggleImage(img.id, img.active)}>
                      {img.active ? "Disable" : "Enable"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AppShell>
  );
};
