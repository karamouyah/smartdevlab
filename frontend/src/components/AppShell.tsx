import React, { useEffect, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import {
  Activity,
  Box,
  Clock,
  HelpCircle,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  QrCode,
  ShieldAlert,
  Terminal,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { SmartDevLabLogo } from "./SmartDevLabLogo";
import { SupportDrawer } from "./SupportDrawer";

interface AppShellProps {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({ title, subtitle, children }) => {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const [guideOpen, setGuideOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === "?" || (e.key === "/" && e.shiftKey)) {
        e.preventDefault();
        setGuideOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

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
      {menuOpen && <div className="sidebar-backdrop" onClick={() => setMenuOpen(false)} />}

      <aside className={`sidebar ${menuOpen ? "open" : ""}`}>
        <div className="sidebar-brand">
          <SmartDevLabLogo size={32} subtitle="CS Hardware Lab" lightText />
          <button
            type="button"
            className="sidebar-close-btn"
            aria-label="Close navigation"
            onClick={() => setMenuOpen(false)}
          >
            <X size={18} />
          </button>
        </div>

        <nav className="sidebar-nav">
          {user?.role === "STUDENT" && (
            <>
              <div className="nav-section-label">Workspace</div>
              <NavLink to="/student" className={({ isActive }) => `side-link ${isActive ? "active" : ""}`}>
                <LayoutDashboard size={16} /> Console Overview
              </NavLink>
              <NavLink to="/book-compute" className={({ isActive }) => `side-link ${isActive ? "active" : ""}`}>
                <Terminal size={16} /> Compute Booking
              </NavLink>
              <NavLink to="/book-equipment" className={({ isActive }) => `side-link ${isActive ? "active" : ""}`}>
                <Box size={16} /> Equipment Loans
              </NavLink>
            </>
          )}

          {user?.role === "TECHNICIAN" && (
            <>
              <div className="nav-section-label">Infrastructure</div>
              <NavLink to="/admin" className={({ isActive }) => `side-link ${isActive ? "active" : ""}`}>
                <Activity size={16} /> Operations &amp; Quotas
              </NavLink>
            </>
          )}

          <div className="nav-section-label">Hardware Terminal</div>
          <NavLink to="/locker" className={({ isActive }) => `side-link ${isActive ? "active" : ""}`}>
            <QrCode size={16} /> Smart Locker Kiosk
          </NavLink>
        </nav>

        <div className="sidebar-footer">
          {user ? (
            <>
              <div className="user-card">
                <div className="avatar">{initials}</div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: "0.82rem", fontWeight: 600, color: "#fafafa", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                    {user.fullName}
                  </div>
                  <div style={{ fontSize: "0.7rem", color: "#71717a" }}>
                    {user.role === "TECHNICIAN" ? "Lab Technician" : "CS Student"}
                  </div>
                </div>
              </div>
              <button
                className="btn btn-outline"
                style={{ width: "100%", justifyContent: "center", background: "#18181b", color: "#d4d4d8", borderColor: "#27272a" }}
                onClick={logout}
              >
                <LogOut size={14} /> Sign out
              </button>
            </>
          ) : (
            <NavLink to="/login" className="btn btn-accent" style={{ width: "100%", justifyContent: "center" }}>
              <Lock size={14} /> Sign in
            </NavLink>
          )}
        </div>
      </aside>

      <div className="main-area">
        <header className="main-header">
          <div className="header-left">
            <button
              type="button"
              className="mobile-menu-btn"
              aria-label="Open navigation menu"
              onClick={() => setMenuOpen(true)}
            >
              <Menu size={18} />
            </button>
            <div style={{ minWidth: 0 }}>
              <h1>{title}</h1>
              {subtitle && <div className="header-subtitle">{subtitle}</div>}
            </div>
          </div>

          <div className="header-pills">
            {user?.role === "STUDENT" && (
              <>
                <span className="quota-pill">
                  <Clock size={14} /> {user.hourQuota.toFixed(2)}h
                </span>
                {user.blocked && (
                  <span className="status-tag tag-bad">
                    <ShieldAlert size={13} /> Blocked
                  </span>
                )}
              </>
            )}
            {user?.role === "TECHNICIAN" && (
              <span className="status-tag tag-ok">
                <span className="dot dot-green" /> Tech
              </span>
            )}
            <button type="button" className="support-trigger" onClick={() => setGuideOpen(true)}>
              <HelpCircle size={14} /> Guide <span className="kbd-chip">?</span>
            </button>
          </div>
        </header>

        <main className="main-content">{children}</main>
      </div>

      <SupportDrawer open={guideOpen} onClose={() => setGuideOpen(false)} />
    </div>
  );
};
