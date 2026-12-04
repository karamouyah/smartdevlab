import React from "react";
import { NavLink } from "react-router-dom";
import {
  Activity,
  Box,
  Clock,
  Cpu,
  LayoutDashboard,
  Lock,
  LogOut,
  QrCode,
  ShieldAlert,
  Terminal,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

interface AppShellProps {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({ title, subtitle, children }) => {
  const { user, logout } = useAuth();
  const initials = user
    ? user.fullName
        .split(" ")
        .slice(0, 2)
        .map((p) => p[0])
        .join("")
        .toUpperCase()
    : "KL";

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <div className="brand-icon">
            <Cpu size={20} />
          </div>
          <div>
            <div className="brand-title">SmartDevLab</div>
            <span className="brand-sub">CS Department Lab</span>
          </div>
        </div>

        <nav className="sidebar-nav">
          {user?.role === "STUDENT" && (
            <>
              <div className="nav-section-label">Student Workspace</div>
              <NavLink to="/student" className={({ isActive }) => `side-link ${isActive ? "active" : ""}`}>
                <LayoutDashboard size={17} /> My Lab Console
              </NavLink>
              <NavLink to="/book-compute" className={({ isActive }) => `side-link ${isActive ? "active" : ""}`}>
                <Terminal size={17} /> Reserve GPU / IoT
              </NavLink>
              <NavLink to="/book-equipment" className={({ isActive }) => `side-link ${isActive ? "active" : ""}`}>
                <Box size={17} /> Reserve VR / Sensors
              </NavLink>
            </>
          )}

          {user?.role === "TECHNICIAN" && (
            <>
              <div className="nav-section-label">Operations &amp; Admin</div>
              <NavLink to="/admin" className={({ isActive }) => `side-link ${isActive ? "active" : ""}`}>
                <Activity size={17} /> Supervision &amp; Quotas
              </NavLink>
            </>
          )}

          <div className="nav-section-label">Lab Hardware</div>
          <NavLink to="/locker" className={({ isActive }) => `side-link ${isActive ? "active" : ""}`}>
            <QrCode size={17} /> Smart Locker Kiosk
          </NavLink>
        </nav>

        <div className="sidebar-footer">
          {user ? (
            <>
              <div className="user-card">
                <div className="avatar">{initials}</div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: "0.85rem", fontWeight: 700, color: "#fff", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                    {user.fullName}
                  </div>
                  <div style={{ fontSize: "0.73rem", color: "#94a3b8" }}>
                    {user.role === "TECHNICIAN" ? "Lab Technician / Admin" : "CS Student"}
                  </div>
                </div>
              </div>
              <button className="btn btn-outline" style={{ width: "100%", justifyContent: "center", background: "#1e293b", color: "#e2e8f0", borderColor: "#334155" }} onClick={logout}>
                <LogOut size={15} /> Sign Out
              </button>
            </>
          ) : (
            <NavLink to="/login" className="btn btn-primary" style={{ width: "100%", justifyContent: "center", textDecoration: "none" }}>
              <Lock size={15} /> Sign In
            </NavLink>
          )}
        </div>
      </aside>

      <div className="main-area">
        <header className="main-header">
          <div>
            <h1>{title}</h1>
            {subtitle && <div className="header-subtitle">{subtitle}</div>}
          </div>
          <div className="header-pills">
            {user?.role === "STUDENT" && (
              <>
                <span className="quota-pill">
                  <Clock size={15} /> {user.hourQuota.toFixed(2)}h Balance
                </span>
                {user.blocked && (
                  <span className="badge badge-bad">
                    <ShieldAlert size={13} /> Account Blocked
                  </span>
                )}
              </>
            )}
            {user?.role === "TECHNICIAN" && (
              <span className="badge badge-info">Administrator Mode</span>
            )}
          </div>
        </header>

        <main className="main-content">{children}</main>
      </div>
    </div>
  );
};
