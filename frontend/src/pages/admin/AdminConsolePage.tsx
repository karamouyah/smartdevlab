import React, { useEffect, useMemo, useState } from "react";
import { Cpu, Layers, Plus, RefreshCw, Search, Users, Wrench } from "lucide-react";
import { api } from "../../api";
import { AppShell } from "../../components/AppShell";
import { InfoHint } from "../../components/InfoHint";
import type { ResourceHealth, SoftwareImage, User } from "../../types";

export const AdminConsolePage: React.FC = () => {
  const [tab, setTab] = useState<"hardware" | "students" | "images">("hardware");
  const [health, setHealth] = useState<ResourceHealth[]>([]);
  const [images, setImages] = useState<SoftwareImage[]>([]);
  const [students, setStudents] = useState<User[]>([]);

  // Filters & search
  const [hwFilter, setHwFilter] = useState<"ALL" | "COMPUTE" | "EQUIPMENT" | "MAINT">("ALL");
  const [hwSearch, setHwSearch] = useState("");
  const [stuSearch, setStuSearch] = useState("");

  // Custom quota allocation
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [bonusHours, setBonusHours] = useState(15);
  const [bonusNote, setBonusNote] = useState("Final-year project (PFE) GPU boost");

  // Add image form toggle
  const [showAddImage, setShowAddImage] = useState(false);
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

  const toggleIsolation = async (id: string, name: string, currentlyMaintenance: boolean) => {
    setError(null);
    try {
      await api.adminIsolateNode(id, !currentlyMaintenance);
      setMessage(
        currentlyMaintenance
          ? `${name} is back online and available for student bookings.`
          : `${name} was put into Maintenance Mode. New bookings are blocked.`
      );
      await loadAll();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const quickGrantHours = async (student: User, hours: number, note: string) => {
    setError(null);
    try {
      const updated = await api.adminGrantBonus(student.id, hours, note);
      setMessage(`Added +${hours}h to ${updated.fullName}. New balance: ${updated.hourQuota}h.`);
      await loadAll();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleGrantCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    const target = students.find((s) => s.id === selectedStudentId);
    if (!target) return;
    await quickGrantHours(target, bonusHours, bonusNote);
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
      setShowAddImage(false);
      setMessage("New software image added and visible to students.");
      await loadAll();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleToggleImage = async (img: SoftwareImage) => {
    setError(null);
    try {
      await api.adminToggleImage(img.id, !img.active);
      setMessage(img.active ? `${img.name} hidden from new bookings.` : `${img.name} is now visible to students.`);
      await loadAll();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const filteredHealth = useMemo(() => {
    return health.filter(({ resource }) => {
      if (hwFilter === "COMPUTE" && resource.category !== "COMPUTE") return false;
      if (hwFilter === "EQUIPMENT" && resource.category !== "EQUIPMENT") return false;
      if (hwFilter === "MAINT" && resource.status !== "MAINTENANCE") return false;
      const q = hwSearch.trim().toLowerCase();
      if (q && !resource.name.toLowerCase().includes(q) && !resource.specs.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [health, hwFilter, hwSearch]);

  const filteredStudents = useMemo(() => {
    const q = stuSearch.trim().toLowerCase();
    if (!q) return students;
    return students.filter((s) => s.fullName.toLowerCase().includes(q) || s.email.toLowerCase().includes(q));
  }, [students, stuSearch]);

  const availCount = health.filter((h) => h.resource.status === "AVAILABLE").length;
  const inUseCount = health.filter((h) => h.resource.status === "IN_USE").length;
  const maintCount = health.filter((h) => h.resource.status === "MAINTENANCE").length;
  const blockedCount = students.filter((s) => s.blocked).length;

  return (
    <AppShell
      title="Technician Supervision & Admin"
      subtitle="Monitor lab servers, manage maintenance, allocate student hours, and update software images"
    >
      {error && <div className="alert alert-error">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}

      <div className="metrics-strip">
        <div className="metric-cell">
          <div className="metric-label">Ready for Use</div>
          <div className="metric-value">{availCount}</div>
        </div>
        <div className="metric-cell">
          <div className="metric-label">Currently Busy</div>
          <div className="metric-value">{inUseCount}</div>
        </div>
        <div className="metric-cell">
          <div className="metric-label">In Maintenance</div>
          <div className="metric-value" style={{ color: maintCount > 0 ? "var(--warn)" : "var(--ink)" }}>{maintCount}</div>
        </div>
        <div className="metric-cell">
          <div className="metric-label">Blocked Students</div>
          <div className="metric-value" style={{ color: blockedCount > 0 ? "var(--danger)" : "var(--ink)" }}>{blockedCount}</div>
        </div>
      </div>

      {/* Friendly Navigation Tabs */}
      <div className="tab-bar">
        <button type="button" className={`tab-btn ${tab === "hardware" ? "active" : ""}`} onClick={() => setTab("hardware")}>
          <Cpu size={15} /> Lab Hardware Health <span className="tab-count">{health.length}</span>
        </button>
        <button type="button" className={`tab-btn ${tab === "students" ? "active" : ""}`} onClick={() => setTab("students")}>
          <Users size={15} /> Student Quotas <span className="tab-count">{students.length}</span>
        </button>
        <button type="button" className={`tab-btn ${tab === "images" ? "active" : ""}`} onClick={() => setTab("images")}>
          <Layers size={15} /> Software Images <span className="tab-count">{images.length}</span>
        </button>
      </div>

      {/* TAB 1: LAB HARDWARE */}
      {tab === "hardware" && (
        <div className="panel">
          <div className="panel-header">
            <div className="chip-group" style={{ marginBottom: 0 }}>
              <button type="button" className={`chip-btn ${hwFilter === "ALL" ? "active" : ""}`} onClick={() => setHwFilter("ALL")}>
                All ({health.length})
              </button>
              <button type="button" className={`chip-btn ${hwFilter === "COMPUTE" ? "active" : ""}`} onClick={() => setHwFilter("COMPUTE")}>
                Compute Servers
              </button>
              <button type="button" className={`chip-btn ${hwFilter === "EQUIPMENT" ? "active" : ""}`} onClick={() => setHwFilter("EQUIPMENT")}>
                Locker Kits
              </button>
              <button type="button" className={`chip-btn ${hwFilter === "MAINT" ? "active" : ""}`} onClick={() => setHwFilter("MAINT")}>
                Maintenance ({maintCount})
              </button>
            </div>

            <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
              <div className="search-input-wrap">
                <Search size={14} className="search-input-icon" />
                <input placeholder="Search node or spec..." value={hwSearch} onChange={(e) => setHwSearch(e.target.value)} />
              </div>
              <button className="btn btn-outline" onClick={loadAll}>
                <RefreshCw size={13} /> Refresh
              </button>
            </div>
          </div>

          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Hardware</th>
                  <th>Specifications</th>
                  <th>Status</th>
                  <th>Latest Health</th>
                  <th>Maintenance <InfoHint text="Put faulty servers in Maintenance to block new bookings until repaired." /></th>
                </tr>
              </thead>
              <tbody>
                {filteredHealth.map(({ resource, latestTelemetry }) => {
                  const isMaint = resource.status === "MAINTENANCE";
                  const statusLabel =
                    resource.status === "AVAILABLE" ? "Healthy & Ready" :
                    isMaint ? "Maintenance Mode" : "Busy (In Use)";
                  return (
                    <tr key={resource.id}>
                      <td>
                        <strong>{resource.name}</strong>
                        {resource.lockerDoorId && (
                          <div className="mono" style={{ color: "var(--muted)" }}>Locker #{resource.lockerDoorId}</div>
                        )}
                      </td>
                      <td>
                        <span className="status-tag tag-neutral">{resource.hardwareType}</span>{" "}
                        <span style={{ fontSize: "0.82rem", color: "var(--ink-secondary)" }}>{resource.specs}</span>
                      </td>
                      <td>
                        <span className={`status-tag ${resource.status === "AVAILABLE" ? "tag-ok" : isMaint ? "tag-bad" : "tag-warn"}`}>
                          <span className={`dot ${resource.status === "AVAILABLE" ? "dot-green" : isMaint ? "dot-red" : "dot-amber"}`} />
                          {statusLabel}
                        </span>
                      </td>
                      <td style={{ minWidth: 190 }}>
                        {latestTelemetry ? (
                          <div>
                            <div className="mono" style={{ display: "flex", justifyContent: "space-between" }}>
                              <span>CPU {latestTelemetry.cpuPct}%</span>
                              <span style={{ color: latestTelemetry.tempC >= 85 ? "var(--danger)" : "var(--success)", fontWeight: 600 }}>
                                {latestTelemetry.tempC >= 85 ? `Hot (${latestTelemetry.tempC}°C)` : `Normal (${latestTelemetry.tempC}°C)`}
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
                          <span style={{ color: "var(--muted)", fontSize: "0.8rem" }}>Idle / No recent load</span>
                        )}
                      </td>
                      <td>
                        <button
                          className={`btn ${isMaint ? "btn-accent" : "btn-danger"}`}
                          onClick={() => toggleIsolation(resource.id, resource.name, isMaint)}
                        >
                          <Wrench size={13} />
                          {isMaint ? "Bring Back Online" : "Put in Maintenance"}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: STUDENT QUOTAS */}
      {tab === "students" && (
        <div className="grid-checkout">
          <div className="panel">
            <div className="panel-header">
              <h3>Student Accounts &amp; Quick Top-Up</h3>
              <div className="search-input-wrap">
                <Search size={14} className="search-input-icon" />
                <input placeholder="Filter by student name or email..." value={stuSearch} onChange={(e) => setStuSearch(e.target.value)} />
              </div>
            </div>

            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Balance</th>
                    <th>Status</th>
                    <th>Quick Add Hours</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredStudents.map((s) => (
                    <tr key={s.id}>
                      <td>
                        <strong>{s.fullName}</strong>
                        <div className="mono" style={{ color: "var(--muted)" }}>{s.email}</div>
                      </td>
                      <td className="mono" style={{ fontWeight: 700 }}>{s.hourQuota.toFixed(1)}h</td>
                      <td>
                        <span className={`status-tag ${s.blocked ? "tag-bad" : "tag-ok"}`}>
                          {s.blocked ? "Blocked (Overdue Kit)" : "Active"}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: "flex", gap: 6 }}>
                          <button className="btn btn-outline" onClick={() => quickGrantHours(s, 10, "Quick +10h project grant")}>
                            +10h
                          </button>
                          <button className="btn btn-outline" onClick={() => quickGrantHours(s, 20, "Final-year project +20h grant")}>
                            +20h
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="panel summary-sticky">
            <div className="panel-header">
              <h3>Custom Hour Allocation</h3>
            </div>
            <form onSubmit={handleGrantCustom}>
              <label className="label">Choose Student</label>
              <select value={selectedStudentId} onChange={(e) => setSelectedStudentId(e.target.value)}>
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.fullName} ({s.hourQuota.toFixed(1)}h)
                  </option>
                ))}
              </select>

              <label className="label">Hours to Add</label>
              <input type="number" min={1} max={200} value={bonusHours} onChange={(e) => setBonusHours(Number(e.target.value))} required />

              <label className="label">Reason / Project Note</label>
              <input value={bonusNote} onChange={(e) => setBonusNote(e.target.value)} />

              <button className="btn btn-primary" type="submit" style={{ width: "100%", justifyContent: "center" }}>
                Grant Bonus Hours
              </button>
            </form>
          </div>
        </div>
      )}

      {/* TAB 3: SOFTWARE IMAGES */}
      {tab === "images" && (
        <div className="panel">
          <div className="panel-header">
            <h3>Software Environments Available to Students</h3>
            <button className="btn btn-primary" onClick={() => setShowAddImage(!showAddImage)}>
              <Plus size={14} /> {showAddImage ? "Close Form" : "Add New Image"}
            </button>
          </div>

          {showAddImage && (
            <form onSubmit={handleCreateImage} style={{ background: "var(--surface-subtle)", border: "1px solid var(--border)", borderRadius: 8, padding: 14, marginBottom: 16 }}>
              <div className="grid-2">
                <div>
                  <label className="label">Environment Name</label>
                  <input placeholder="e.g., TensorFlow AI Studio" value={imgName} onChange={(e) => setImgName(e.target.value)} required />
                </div>
                <div>
                  <label className="label">Version</label>
                  <input placeholder="e.g., 2.18-gpu" value={imgVersion} onChange={(e) => setImgVersion(e.target.value)} required />
                </div>
              </div>
              <div className="grid-2">
                <div>
                  <label className="label">Operating System</label>
                  <input value={imgOs} onChange={(e) => setImgOs(e.target.value)} required />
                </div>
                <div>
                  <label className="label">Docker / Image Path</label>
                  <input placeholder="e.g., smartdevlab/tf:2.18" value={imgDocker} onChange={(e) => setImgDocker(e.target.value)} required />
                </div>
              </div>
              <button className="btn btn-primary" type="submit">Save &amp; Publish Image</button>
            </form>
          )}

          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Environment</th>
                  <th>Base OS &amp; Image Ref</th>
                  <th>Student Visibility</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {images.map((img) => (
                  <tr key={img.id}>
                    <td>
                      <strong>{img.name}</strong> <span style={{ color: "var(--muted)" }}>v{img.version}</span>
                    </td>
                    <td>
                      <div>{img.osBase}</div>
                      <div className="mono" style={{ color: "var(--muted)" }}>{img.dockerRef}</div>
                    </td>
                    <td>
                      <span className={`status-tag ${img.active ? "tag-ok" : "tag-neutral"}`}>
                        {img.active ? "Visible to Students" : "Hidden"}
                      </span>
                    </td>
                    <td>
                      <button className="btn btn-outline" onClick={() => handleToggleImage(img)}>
                        {img.active ? "Hide from Students" : "Show to Students"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </AppShell>
  );
};
