import React, { useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import { BookOpen, Search, X } from "lucide-react";

interface GuideSection {
  id: string;
  tabLabel: string;
  title: string;
  summary: string;
  steps: { action: string; detail: string }[];
  rules: string[];
  faqs: { q: string; a: string }[];
}

const GUIDE_SECTIONS: GuideSection[] = [
  {
    id: "student",
    tabLabel: "Console",
    title: "Student Lab Console",
    summary: "Manage active GPU/IoT containers, retrieve SSH/Web IDE credentials, inspect fault logs, and track hour quotas.",
    steps: [
      { action: "Deploy or Cancel Pending Slots", detail: "Use 'Deploy Container Now' on a RESERVED slot to trigger container startup immediately, or 'Cancel & Refund' to return frozen hours." },
      { action: "Connect to Running Environments", detail: "Copy the generated SSH command ($ ssh stu_xxx@...) or open the Web IDE link directly from the dark terminal block." },
      { action: "Test Thermal & Fault Protection", detail: "Use the 'Monitoring Test' buttons on a running session to simulate normal pulses, OOM, crashes, or a >5-minute overheat cutoff." },
      { action: "Use Smart Locker QR Passes", detail: "Show the QR code card under 'Smart Locker QR Passes' at the physical locker kiosk to unlock your reserved kit." },
    ],
    rules: [
      "Sessions overheating (≥ 85.0°C) for 5+ minutes, crashing, or exceeding GPU memory are cleanly terminated with an error report.",
      "Returning an overdue kit at the Smart Locker automatically lifts account reservation blocks.",
    ],
    faqs: [
      { q: "Why is my account blocked?", a: "An equipment loan passed its due time without a validated return. Return the kit at the Smart Locker Kiosk to unblock." },
      { q: "Where do cancelled hours go?", a: "Cancelling a RESERVED slot before deployment immediately refunds frozen hours back into your Quota Ledger." },
    ],
  },
  {
    id: "compute",
    tabLabel: "Compute",
    title: "Reserve GPU / IoT Compute",
    summary: "Book GPU servers or IoT testbed clusters with pre-configured software images and freeze quota hours.",
    steps: [
      { action: "1. Select Hardware Node", detail: "Choose an AVAILABLE node (nodes in MAINTENANCE are disabled). Check vCPU, GPU, and RAM specs." },
      { action: "2. Pick Software Image", detail: "Select a pre-configured image (e.g., PyTorch 2.4, ROS 2 Jazzy, or Embedded Linux) managed by lab admins." },
      { action: "3. Set Schedule & Duration", detail: "Choose start offset (0 min for immediate slot) and duration in hours. Verify 'Balance After' in the summary ticket." },
      { action: "4. Confirm & Freeze", detail: "Click 'Confirm Slot & Freeze Hours'. Hours are reserved atomically to prevent double-booking." },
    ],
    rules: [
      "Overlapping bookings on the same node are rejected automatically.",
      "Insufficient hour quota prevents reservation until a technician allocates additional project hours.",
    ],
    faqs: [
      { q: "Why is a node disabled?", a: "Nodes marked MAINTENANCE have been isolated by a technician and cannot accept reservations." },
      { q: "When do credentials appear?", a: "At slot start time (every 15s via scheduler) or immediately via 'Deploy Container Now' on your console." },
    ],
  },
  {
    id: "locker",
    tabLabel: "Smart Locker",
    title: "Equipment & Smart Locker Flow",
    summary: "Reserve VR headsets or IoT sensor kits online, unlock the locker via QR code, and validate returns on screen.",
    steps: [
      { action: "1. Reserve Physical Kit", detail: "Students book VR headsets or IoT kits from 'Equipment Loans' to generate a unique SDL-QR token." },
      { action: "2. Scan QR & Unlock Door", detail: "At the Smart Locker Terminal, select or enter the QR token and click '1. Scan QR & Unlock' to open the bay." },
      { action: "3. Close Door (Start Countdown)", detail: "Retrieve the hardware and click '2. Close Door' to lock the bay and start the active loan countdown." },
      { action: "4. Validate Return on Screen", detail: "Place equipment back in the locker and click '3. Validate Return' to mark the kit AVAILABLE again." },
    ],
    rules: [
      "Loans past dueAt trigger an automatic overdue block on new reservations and deduct a -5.0h quota penalty.",
      "Use 'Run Overdue Check' in the kiosk header to test overdue enforcement immediately.",
    ],
    faqs: [
      { q: "What happens if I don't click Close Door?", a: "The loan countdown begins once the door closure event is recorded after pickup." },
      { q: "How do I unblock an overdue student?", a: "Validate the return of all overdue kits for that student using their QR token on the kiosk screen." },
    ],
  },
  {
    id: "admin",
    tabLabel: "Technician",
    title: "Technician Supervision & Admin",
    summary: "Monitor infrastructure telemetry, isolate faulty servers for maintenance, manage OS images, and grant bonus hours.",
    steps: [
      { action: "Monitor Node Health", detail: "Review live CPU utilization and thermal readings (°C). Readings ≥ 85°C highlight in red." },
      { action: "Isolate Faulty Hardware", detail: "Click 'Isolate' on any server to set status to MAINTENANCE and block new student deployments." },
      { action: "Reallocate Student Quotas", detail: "Select a student (e.g., final-year PFE), enter bonus hours + justification, and click 'Allocate Hours'." },
      { action: "Manage Image Catalog", detail: "Add new container images or toggle existing ones active/disabled to control student booking options." },
    ],
    rules: [
      "Only users with TECHNICIAN role can access /admin supervision endpoints.",
      "Disabled software images remain in historical records but are hidden from new student reservations.",
    ],
    faqs: [
      { q: "Does isolating a node delete past logs?", a: "No. Historical sessions, fault reports, and telemetry logs remain preserved for audit." },
      { q: "Where are bonus hours logged?", a: "Every allocation creates an immutable BONUS entry in the student's Quota Ledger." },
    ],
  },
];

function defaultTabForPath(pathname: string): string {
  if (pathname.startsWith("/book-compute")) return "compute";
  if (pathname.startsWith("/book-equipment") || pathname.startsWith("/locker")) return "locker";
  if (pathname.startsWith("/admin")) return "admin";
  return "student";
}

interface SupportDrawerProps {
  open: boolean;
  onClose: () => void;
}

export const SupportDrawer: React.FC<SupportDrawerProps> = ({ open, onClose }) => {
  const { pathname } = useLocation();
  const [activeTab, setActiveTab] = useState(() => defaultTabForPath(pathname));
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (open) {
      setActiveTab(defaultTabForPath(pathname));
      setQuery("");
    }
  }, [open, pathname]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && open) onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const currentSection = useMemo(
    () => GUIDE_SECTIONS.find((s) => s.id === activeTab) ?? GUIDE_SECTIONS[0],
    [activeTab]
  );

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return null;
    return GUIDE_SECTIONS.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        s.summary.toLowerCase().includes(q) ||
        s.steps.some((st) => st.action.toLowerCase().includes(q) || st.detail.toLowerCase().includes(q)) ||
        s.faqs.some((f) => f.q.toLowerCase().includes(q) || f.a.toLowerCase().includes(q))
    );
  }, [query]);

  if (!open) return null;

  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <aside className="drawer-panel" onClick={(e) => e.stopPropagation()} aria-label="Platform Support Guide">
        <div className="drawer-head">
          <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
            <BookOpen size={17} color="#10b981" />
            <div>
              <div style={{ fontWeight: 700, fontSize: "0.94rem" }}>SmartDevLab Guide</div>
              <div style={{ fontSize: "0.72rem", color: "#a1a1aa" }}>Contextual workflows &amp; platform rules</div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close guide"
            style={{ background: "transparent", border: "none", color: "#a1a1aa", cursor: "pointer", padding: 4 }}
          >
            <X size={18} />
          </button>
        </div>

        <div style={{ padding: "10px 16px 0 16px", background: "var(--surface-subtle)" }}>
          <div style={{ position: "relative" }}>
            <Search size={14} style={{ position: "absolute", left: 10, top: 10, color: "var(--muted)" }} />
            <input
              placeholder="Search guide (e.g. overheat, QR, quota, isolate)..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              style={{ paddingLeft: 30, marginBottom: 8, fontSize: "0.82rem" }}
            />
          </div>
        </div>

        {!searchResults && (
          <div className="drawer-tabs">
            {GUIDE_SECTIONS.map((s) => (
              <button
                key={s.id}
                type="button"
                className={`drawer-tab ${activeTab === s.id ? "active" : ""}`}
                onClick={() => setActiveTab(s.id)}
              >
                {s.tabLabel}
              </button>
            ))}
          </div>
        )}

        <div className="drawer-body">
          {searchResults ? (
            <div>
              <div className="label" style={{ marginBottom: 10 }}>
                {searchResults.length} matching section(s)
              </div>
              {searchResults.length === 0 ? (
                <p style={{ color: "var(--muted)", fontSize: "0.84rem" }}>No matching guide topics found.</p>
              ) : (
                searchResults.map((s) => (
                  <div
                    key={s.id}
                    style={{ border: "1px solid var(--border)", borderRadius: 7, padding: 12, marginBottom: 10, cursor: "pointer" }}
                    onClick={() => {
                      setActiveTab(s.id);
                      setQuery("");
                    }}
                  >
                    <div style={{ fontWeight: 700, fontSize: "0.88rem" }}>{s.title}</div>
                    <div style={{ fontSize: "0.8rem", color: "var(--muted)", marginTop: 3 }}>{s.summary}</div>
                  </div>
                ))
              )}
            </div>
          ) : (
            <>
              <h3 style={{ margin: "0 0 6px 0", fontSize: "1.02rem" }}>{currentSection.title}</h3>
              <p style={{ margin: "0 0 14px 0", color: "var(--ink-secondary)", fontSize: "0.84rem" }}>
                {currentSection.summary}
              </p>

              <div className="label">How to Use This Workflow</div>
              <div style={{ marginBottom: 12 }}>
                {currentSection.steps.map((st, idx) => (
                  <div key={st.action} className="guide-step">
                    <div className="guide-num">{idx + 1}</div>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: "0.84rem" }}>{st.action}</div>
                      <div style={{ fontSize: "0.8rem", color: "var(--muted)", marginTop: 2 }}>{st.detail}</div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="rule-box">
                <div style={{ fontWeight: 700, marginBottom: 4, fontSize: "0.79rem", textTransform: "uppercase", letterSpacing: "0.04em" }}>
                  Automated Platform Rules
                </div>
                <ul style={{ margin: 0, paddingLeft: 16 }}>
                  {currentSection.rules.map((r) => (
                    <li key={r} style={{ marginBottom: 3 }}>{r}</li>
                  ))}
                </ul>
              </div>

              <div className="label" style={{ marginTop: 14, marginBottom: 6 }}>Common Questions</div>
              {currentSection.faqs.map((f) => (
                <div key={f.q} style={{ border: "1px solid var(--border)", borderRadius: 6, padding: "9px 11px", marginBottom: 8 }}>
                  <div style={{ fontWeight: 600, fontSize: "0.82rem" }}>{f.q}</div>
                  <div style={{ fontSize: "0.79rem", color: "var(--muted)", marginTop: 3 }}>{f.a}</div>
                </div>
              ))}
            </>
          )}
        </div>
      </aside>
    </div>
  );
};
