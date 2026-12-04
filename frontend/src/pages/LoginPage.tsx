import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Activity, Cpu, Lock, QrCode, ShieldCheck, UserPlus } from "lucide-react";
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
      {/* Left Branded Laboratory Hero */}
      <section className="login-hero">
        <div>
          <span className="hero-badge">
            <Cpu size={15} /> Computer Science Hardware Sharing Platform
          </span>
          <h1 className="hero-title">SmartDevLab Cloud &amp; Physical Lab Access</h1>
          <p className="hero-desc">
            Reserve GPU compute nodes and IoT testbeds with automated container deployment, live thermal monitoring, and QR-secured smart locker equipment loans.
          </p>

          <div className="hero-features">
            <div className="hero-feature">
              <Activity size={20} color="#2dd4bf" style={{ flexShrink: 0, marginTop: 2 }} />
              <div>
                <strong>Automated Orchestration &amp; Telemetry</strong>
                <div style={{ fontSize: "0.84rem", color: "#94a3b8" }}>
                  Auto-provisioned PyTorch, ROS, and Embedded Linux containers with 5-minute thermal fault protection.
                </div>
              </div>
            </div>
            <div className="hero-feature">
              <QrCode size={20} color="#60a5fa" style={{ flexShrink: 0, marginTop: 2 }} />
              <div>
                <strong>Smart Locker Hardware Lending</strong>
                <div style={{ fontSize: "0.84rem", color: "#94a3b8" }}>
                  Instant QR unlock for VR headsets and IoT sensor kits with automated loan countdowns.
                </div>
              </div>
            </div>
            <div className="hero-feature">
              <ShieldCheck size={20} color="#34d399" style={{ flexShrink: 0, marginTop: 2 }} />
              <div>
                <strong>Supervision &amp; Hour Quota Governance</strong>
                <div style={{ fontSize: "0.84rem", color: "#94a3b8" }}>
                  Real-time server health monitoring, maintenance isolation, and project quota management.
                </div>
              </div>
            </div>
          </div>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "0.82rem", color: "#94a3b8", paddingTop: 24 }}>
          <span>CS Department &bull; SmartDevLab v1.0</span>
          <Link to="/locker" style={{ color: "#5eead4", textDecoration: "none", fontWeight: 600 }}>
            Open Smart Locker Kiosk &rarr;
          </Link>
        </div>
      </section>

      {/* Right Authentication Panel */}
      <section className="login-panel">
        <div className="login-card">
          <div style={{ marginBottom: 20 }}>
            <h2 style={{ margin: "0 0 4px 0", fontSize: "1.4rem" }}>
              {isRegister ? "Create Student Account" : "Welcome Back"}
            </h2>
            <p style={{ margin: 0, color: "var(--muted)", fontSize: "0.88rem" }}>
              {isRegister
                ? "Register with your university email to receive a 20h starter quota."
                : "Sign in to access your compute console or technician supervision panel."}
            </p>
          </div>

          {error && <div className="alert alert-error">{error}</div>}

          <form onSubmit={handleSubmit}>
            {isRegister && (
              <>
                <label className="label">Full Name</label>
                <input
                  placeholder="e.g., Lina Mansouri"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                />
              </>
            )}

            <label className="label">University Email</label>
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
              style={{ width: "100%", justifyContent: "center", padding: "11px 16px", fontSize: "0.95rem" }}
            >
              {isRegister ? <UserPlus size={17} /> : <Lock size={17} />}
              {submitting ? "Authenticating..." : isRegister ? "Create Account & Sign In" : "Sign In"}
            </button>
          </form>

          <div style={{ marginTop: 14, textAlign: "center" }}>
            <button
              type="button"
              className="btn btn-outline"
              style={{ width: "100%", justifyContent: "center" }}
              onClick={() => {
                setError(null);
                setIsRegister(!isRegister);
              }}
            >
              {isRegister ? "Already have an account? Sign In" : "New student? Register an account"}
            </button>
          </div>

          {!isRegister && (
            <div style={{ marginTop: 22, paddingTop: 16, borderTop: "1px solid var(--border)" }}>
              <span className="label" style={{ marginBottom: 8 }}>One-Click Demo Role Sign-In</span>
              <div style={{ display: "grid", gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-outline"
                  style={{ justifyContent: "space-between" }}
                  disabled={submitting}
                  onClick={() => performLogin("student@smartdevlab.edu", "student123")}
                >
                  <span><strong>Student</strong> &mdash; Amine Benali</span>
                  <span className="badge badge-info">22h Quota</span>
                </button>
                <button
                  type="button"
                  className="btn btn-outline"
                  style={{ justifyContent: "space-between" }}
                  disabled={submitting}
                  onClick={() => performLogin("pfe@smartdevlab.edu", "student123")}
                >
                  <span><strong>Final-Year Student</strong> &mdash; Sara Idrissi</span>
                  <span className="badge badge-ok">38h Quota</span>
                </button>
                <button
                  type="button"
                  className="btn btn-outline"
                  style={{ justifyContent: "space-between" }}
                  disabled={submitting}
                  onClick={() => performLogin("nadia@smartdevlab.edu", "student123")}
                >
                  <span><strong>Blocked Student</strong> &mdash; Nadia Tazi</span>
                  <span className="badge badge-bad">Overdue</span>
                </button>
                <button
                  type="button"
                  className="btn btn-outline"
                  style={{ justifyContent: "space-between" }}
                  disabled={submitting}
                  onClick={() => performLogin("admin@smartdevlab.edu", "admin123")}
                >
                  <span><strong>Technician / Admin</strong> &mdash; Karim</span>
                  <span className="badge badge-warn">Supervision</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
