import React, { useEffect, useState } from "react";
import { RefreshCw, Wrench } from "lucide-react";
import { api } from "../../api";
import { AppShell } from "../../components/AppShell";
import { InfoHint } from "../../components/InfoHint";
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
      setMessage(currentlyMaintenance ? "Resource restored to AVAILABLE pool." : "Resource isolated for MAINTENANCE.");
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
      setMessage(`Allocated +${bonusHours}h to ${updated.fullName} (balance: ${updated.hourQuota}h).`);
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
      title="Operations & Supervision"
      subtitle="Infrastructure health, node maintenance isolation, student quota allocation, and image catalog"
    >
      {error && <div className="alert alert-error">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}

      <div className="metrics-strip">
        <div className="metric-cell">
          <div className="metric-label">Available Nodes / Kits</div>
          <div className="metric-value">{availCount}</div>
        </div>
        <div className="metric-cell">
          <div className="metric-label">Active / In Use</div>
          <div className="metric-value">{inUseCount}</div>
        </div>
        <div className="metric-cell">
          <div className="metric-label">Maintenance</div>
          <div className="metric-value">{maintCount}</div>
        </div>
        <div className="metric-cell">
          <div className="metric-label">Blocked Accounts</div>
          <div className="metric-value" style={{ color: blockedCount > 0 ? "var(--danger)" : "var(--ink)" }}>
            {blockedCount}
          </div>
        </div>
      </div>

      <div className="panel">
        <div className="panel-header">
          <h3>Infrastructure Health &amp; Node Isolation</h3>
          <button className="btn btn-outline" onClick={loadAll}>
            <RefreshCw size={13} /> Refresh
          </button>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Resource</th>
                <th>Type &amp; Specs</th>
                <th>Status</th>
                <th>Telemetry (CPU / Temp)</th>
                <th>Control <InfoHint text="Isolating a faulty node sets it to MAINTENANCE and rejects new reservations until restored." /></th>
              </tr>
            </thead>
            <tbody>
              {health.map(({ resource, latestTelemetry }) => (
                <tr key={resource.id}>
                  <td>
                    <strong>{resource.name}</strong>
                    {resource.lockerDoorId && (
                      <div className="mono" style={{ color: "var(--muted)" }}>Door #{resource.lockerDoorId}</div>
                    )}
                  </td>
                  <td>
                    <span className="status-tag tag-neutral">{resource.category}</span>{" "}
                    <span style={{ fontSize: "0.82rem", color: "var(--ink-secondary)" }}>{resource.specs}</span>
                  </td>
                  <td>
                    <span className={`status-tag ${
                      resource.status === "AVAILABLE" ? "tag-ok" :
                      resource.status === "MAINTENANCE" ? "tag-bad" : "tag-warn"
                    }`}>
                      <span className={`dot ${resource.status === "AVAILABLE" ? "dot-green" : resource.status === "MAINTENANCE" ? "dot-red" : "dot-amber"}`} />
                      {resource.status}
                    </span>
                  </td>
                  <td style={{ minWidth: 190 }}>
                    {latestTelemetry ? (
                      <div>
                        <div className="mono" style={{ display: "flex", justifyContent: "space-between" }}>
                          <span>{latestTelemetry.cpuPct}% CPU</span>
                          <span style={{ color: latestTelemetry.tempC >= 85 ? "var(--danger)" : "var(--ink)", fontWeight: 600 }}>
                            {latestTelemetry.tempC}°C
                          </span>
                        </div>
                        <div className="meter-track">
                          <div
                            className="meter-fill"
                            style={{
                              width: `${Math.min(100, latestTelemetry.cpuPct)}%`,
                              background: latestTelemetry.tempC >= 85 ? "var(--danger)" : "#10b981",
                            }}
                          />
                        </div>
                      </div>
                    ) : (
                      <span style={{ color: "var(--muted)", fontSize: "0.8rem" }}>—</span>
                    )}
                  </td>
                  <td>
                    <button
                      className={`btn ${resource.status === "MAINTENANCE" ? "btn-primary" : "btn-danger"}`}
                      onClick={() => toggleIsolation(resource.id, resource.status === "MAINTENANCE")}
                    >
                      <Wrench size={13} />
                      {resource.status === "MAINTENANCE" ? "Restore" : "Isolate"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid-2">
        <div className="panel">
          <div className="panel-header">
            <h3>Student Hour Quotas</h3>
          </div>
          <form onSubmit={handleGrantBonus}>
            <label className="label">Student Account</label>
            <select value={selectedStudentId} onChange={(e) => setSelectedStudentId(e.target.value)}>
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.fullName} ({s.email}) — {s.hourQuota}h {s.blocked ? "[BLOCKED]" : ""}
                </option>
              ))}
            </select>
            <div className="grid-2">
              <div>
                <label className="label">Bonus Hours</label>
                <input type="number" min={1} max={200} value={bonusHours} onChange={(e) => setBonusHours(Number(e.target.value))} required />
              </div>
              <div>
                <label className="label">Note</label>
                <input value={bonusNote} onChange={(e) => setBonusNote(e.target.value)} />
              </div>
            </div>
            <button className="btn btn-primary" type="submit">Allocate Hours</button>
          </form>

          <div className="table-scroll" style={{ marginTop: 14 }}>
            <table>
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Balance</th>
                  <th>State</th>
                </tr>
              </thead>
              <tbody>
                {students.map((s) => (
                  <tr key={s.id}>
                    <td>
                      <strong>{s.fullName}</strong>
                      <div className="mono" style={{ color: "var(--muted)" }}>{s.email}</div>
                    </td>
                    <td className="mono" style={{ fontWeight: 600 }}>{s.hourQuota.toFixed(1)}h</td>
                    <td>
                      <span className={`status-tag ${s.blocked ? "tag-bad" : "tag-ok"}`}>
                        {s.blocked ? "Blocked" : "Active"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="panel">
          <div className="panel-header">
            <h3>Software Image Catalog</h3>
          </div>
          <form onSubmit={handleCreateImage}>
            <div className="grid-2">
              <div>
                <label className="label">Name</label>
                <input placeholder="TensorFlow Studio" value={imgName} onChange={(e) => setImgName(e.target.value)} required />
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
            <button className="btn btn-primary" type="submit">Add Image</button>
          </form>

          <div className="table-scroll" style={{ marginTop: 14 }}>
            <table>
              <thead>
                <tr>
                  <th>Image</th>
                  <th>Status</th>
                  <th>Toggle</th>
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
                      <span className={`status-tag ${img.active ? "tag-ok" : "tag-bad"}`}>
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
      </div>
    </AppShell>
  );
};
