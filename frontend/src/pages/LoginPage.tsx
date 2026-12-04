import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, HelpCircle, Lock, UserPlus } from "lucide-react";
import { SmartDevLabLogo } from "../components/SmartDevLabLogo";
import { SupportDrawer } from "../components/SupportDrawer";
import { useAuth } from "../context/AuthContext";

export const LoginPage: React.FC = () => {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [isRegister, setIsRegister] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("student@smartdevlab.edu");
  const [password, setPassword] = useState("student123");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [guideOpen, setGuideOpen] = useState(false);

  const performLogin = async (targetEmail: string, targetPassword: string) => {
    setError(null);
    setSubmitting(true);
    try {
      const u = await login(targetEmail, targetPassword);
      navigate(u.role === "TECHNICIAN" ? "/admin" : "/student");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isRegister) {
      await performLogin(email, password);
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const u = await register(fullName, email, password);
      navigate(u.role === "TECHNICIAN" ? "/admin" : "/student");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="login-shell">
      {/* Left Hardware Topology Blueprint */}
      <section className="login-hero">
        <div>
          <SmartDevLabLogo size={38} subtitle="Computer Science Department" lightText />

          <div className="hero-tag">
            <span className="dot dot-green" /> Laboratory Control Plane
          </div>
          <h1 className="hero-title">Shared Compute Nodes &amp; Smart Locker Inventory</h1>
          <p className="hero-desc">
            Book GPU servers and Jetson testbeds with automated container orchestration, thermal protection, and QR-verified physical equipment lending.
          </p>

          <div className="topology-box">
            <div className="topology-header">
              <span>Live Lab Topology</span>
              <span className="mono">CLUSTER-CS-01</span>
            </div>
            <div className="topology-row">
              <span><span className="dot dot-green" /> &nbsp;<strong>GPU-Node-A100-01</strong></span>
              <span className="mono" style={{ color: "#a1a1aa" }}>2x A100 80GB • PyTorch 2.4</span>
            </div>
            <div className="topology-row">
              <span><span className="dot dot-amber" /> &nbsp;<strong>IoT-Cluster-Jetson-01</strong></span>
              <span className="mono" style={{ color: "#a1a1aa" }}>4x Orin Nano • ROS 2 Jazzy</span>
            </div>
            <div className="topology-row">
              <span><span className="dot dot-red" /> &nbsp;<strong>GPU-Node-RTX4090-03</strong></span>
              <span className="mono" style={{ color: "#fca5a5" }}>MAINTENANCE</span>
            </div>
            <div className="topology-row">
              <span><span className="dot dot-green" /> &nbsp;<strong>Smart Locker Cabinet #1</strong></span>
              <span className="mono" style={{ color: "#a1a1aa" }}>Doors #101–#202 • QR Active</span>
            </div>
          </div>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "0.78rem", color: "#71717a", paddingTop: 24, borderTop: "1px solid #18181b" }}>
          <button
            type="button"
            onClick={() => setGuideOpen(true)}
            style={{ background: "transparent", border: "none", color: "#a1a1aa", cursor: "pointer", padding: 0, display: "inline-flex", alignItems: "center", gap: 5, fontFamily: "inherit", fontSize: "0.78rem" }}
          >
            <HelpCircle size={14} /> Platform Guide
          </button>
          <Link to="/locker" style={{ color: "#10b981", textDecoration: "none", fontWeight: 600, display: "inline-flex", alignItems: "center", gap: 4 }}>
            Smart Locker Kiosk <ArrowRight size={14} />
          </Link>
        </div>
      </section>

      <SupportDrawer open={guideOpen} onClose={() => setGuideOpen(false)} />

      {/* Right Authentication Form */}
      <section className="login-panel">
        <div className="login-card">
          <div className="mobile-login-brand">
            <SmartDevLabLogo size={30} subtitle="CS Hardware Lab" lightText={false} />
            <Link to="/locker" className="btn btn-outline" style={{ padding: "5px 9px", fontSize: "0.75rem" }}>
              Locker Kiosk
            </Link>
          </div>
          <div style={{ marginBottom: 18 }}>
            <h2 style={{ margin: "0 0 4px 0", fontSize: "1.25rem", fontWeight: 700, letterSpacing: "-0.02em" }}>
              {isRegister ? "Register student account" : "Sign in to SmartDevLab"}
            </h2>
            <p style={{ margin: 0, color: "var(--muted)", fontSize: "0.84rem" }}>
              {isRegister
                ? "Includes a 20h semester quota for GPU and IoT reservations."
                : "Use your university credentials or select a demo role below."}
            </p>
          </div>

          {error && <div className="alert alert-error">{error}</div>}

          <form onSubmit={handleSubmit}>
            {isRegister && (
              <>
                <label className="label">Full Name</label>
                <input
                  placeholder="Lina Mansouri"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                />
              </>
            )}

            <label className="label">Email</label>
            <input
              type="email"
              placeholder="name@smartdevlab.edu"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <label className="label">Password</label>
            <input
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />

            <button
              className="btn btn-primary"
              type="submit"
              disabled={submitting}
              style={{ width: "100%", justifyContent: "center", padding: "9px 14px" }}
            >
              {isRegister ? <UserPlus size={15} /> : <Lock size={15} />}
              {submitting ? "Signing in..." : isRegister ? "Create account" : "Sign in"}
            </button>
          </form>

          <button
            type="button"
            className="btn btn-outline"
            style={{ width: "100%", justifyContent: "center", marginTop: 10 }}
            onClick={() => {
              setError(null);
              setIsRegister(!isRegister);
            }}
          >
            {isRegister ? "Back to sign in" : "Create a student account"}
          </button>

          {!isRegister && (
            <div style={{ marginTop: 20 }}>
              <span className="label">Demo Accounts (Click to sign in)</span>
              <div className="demo-table">
                <button
                  type="button"
                  className="demo-row"
                  disabled={submitting}
                  onClick={() => performLogin("student@smartdevlab.edu", "student123")}
                >
                  <span><strong>Amine Benali</strong> <span style={{ color: "var(--muted)" }}>&bull; Student</span></span>
                  <span className="mono" style={{ color: "var(--muted)" }}>22.0h</span>
                </button>
                <button
                  type="button"
                  className="demo-row"
                  disabled={submitting}
                  onClick={() => performLogin("pfe@smartdevlab.edu", "student123")}
                >
                  <span><strong>Sara Idrissi</strong> <span style={{ color: "var(--muted)" }}>&bull; Final-Year</span></span>
                  <span className="mono" style={{ color: "var(--muted)" }}>38.0h</span>
                </button>
                <button
                  type="button"
                  className="demo-row"
                  disabled={submitting}
                  onClick={() => performLogin("nadia@smartdevlab.edu", "student123")}
                >
                  <span><strong>Nadia Tazi</strong> <span style={{ color: "var(--muted)" }}>&bull; Blocked</span></span>
                  <span className="status-tag tag-bad">Overdue</span>
                </button>
                <button
                  type="button"
                  className="demo-row"
                  disabled={submitting}
                  onClick={() => performLogin("admin@smartdevlab.edu", "admin123")}
                >
                  <span><strong>Karim Technician</strong> <span style={{ color: "var(--muted)" }}>&bull; Admin</span></span>
                  <span className="status-tag tag-ok">Tech</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
