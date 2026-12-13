import React, { useState, useEffect } from "react";
import { BACKEND_URL } from "../../lib/api";
import { useAuth } from "../../contexts/AuthContext";
import { Radio, Send, Bell, Clock, CheckCircle, AlertCircle } from "lucide-react";
import { toast, Toaster } from "sonner";
import AdminLayout from "../../components/admin/AdminLayout";

/* ── scoped design tokens (no global pollution) ──────────── */
const G = "#16a34a";   // TheesAI green
const NAVY = "#0f172a";
const BORDER = "#e2e8f0";
const MUTED = "#64748b";
const BG = "#f8fafc";

const bCard = {
  background: "#ffffff",
  border: `1px solid ${BORDER}`,
  borderRadius: 20,
  boxShadow: "0 2px 12px rgba(15,23,42,0.06)",
  overflow: "hidden",
};

const inputStyle = {
  width: "100%",
  padding: "0.65rem 0.9rem",
  border: `1px solid ${BORDER}`,
  borderRadius: 10,
  fontSize: "0.87rem",
  color: NAVY,
  background: "#fff",
  outline: "none",
  fontFamily: "inherit",
  boxSizing: "border-box",
  transition: "border-color 0.15s, box-shadow 0.15s",
};

const labelStyle = {
  fontSize: "0.75rem",
  fontWeight: 700,
  color: "#374151",
  textTransform: "uppercase",
  letterSpacing: "0.06em",
  display: "block",
  marginBottom: "0.4rem",
};

const focusInput = e => {
  e.target.style.borderColor = G;
  e.target.style.boxShadow = `0 0 0 3px rgba(22,163,74,0.15)`;
};
const blurInput = e => {
  e.target.style.borderColor = BORDER;
  e.target.style.boxShadow = "none";
};

export default function AdminBroadcast() {
  const { currentUser } = useAuth();

  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(false);
  const [broadcasts, setBroadcasts] = useState([]);
  const [selectedTrip, setSelectedTrip] = useState("");
  const [title, setTitle] = useState("🏔️ Travel Update");
  const [description, setDescription] = useState("");

  useEffect(() => {
    if (currentUser) { fetchTrips(); fetchBroadcastHistory(); }
  }, [currentUser]);

  const fetchTrips = async () => {
    try {
      const res = await fetch(`${BACKEND_URL}/api/trips?organizer_email=${encodeURIComponent(currentUser.email)}`);
      if (res.ok) {
        const data = await res.json();
        setTrips(data.trips || []);
        if (data.trips?.length > 0) setSelectedTrip(data.trips[0].id);
      }
    } catch { /* silent */ }
  };

  const fetchBroadcastHistory = async () => {
    try {
      const res = await fetch(`${BACKEND_URL}/api/notifications`);
      if (res.ok) {
        const data = await res.json();
        const filtered = (data.notifications || []).filter(n => n.organizer_id === currentUser.email);
        setBroadcasts(filtered.slice(0, 20));
      }
    } catch { /* silent */ }
  };

  const handleFireBroadcast = async (e) => {
    e.preventDefault();
    if (!selectedTrip || !title || !description) { toast.error("Please fill all fields"); return; }
    setLoading(true);
    try {
      const res = await fetch(
        `${BACKEND_URL}/api/trips/${selectedTrip}/broadcast?organizer_email=${encodeURIComponent(currentUser.email)}`,
        { method: "POST" }
      );
      if (res.ok) {
        toast.success("Broadcast sent to all passengers!");
        setTitle("🏔️ Travel Update");
        setDescription("");
        fetchBroadcastHistory();
      } else {
        const d = await res.json();
        toast.error(d.detail || "Failed to broadcast");
      }
    } catch { toast.error("Network error"); }
    finally { setLoading(false); }
  };

  const selectedTripObj = trips.find(t => t.id === selectedTrip);

  return (
    <AdminLayout
      title="Broadcast"
      subtitle="Send important trip updates and notifications to passengers."
    >
      <Toaster position="top-right" richColors />

      <div
        style={{ display: "grid", gridTemplateColumns: "1fr 380px", gap: "1.5rem" }}
        className="broadcast-layout-grid"
      >
        {/* ── LEFT: Compose ───────────────────────── */}
        <div style={bCard}>
          {/* Card header */}
          <div style={{
            padding: "1.25rem 1.75rem",
            borderBottom: `1px solid ${BORDER}`,
            display: "flex", alignItems: "center", justifyContent: "space-between",
          }}>
            <div>
              <h2 style={{ margin: 0, fontSize: "1.05rem", fontWeight: 800, color: NAVY }}>
                Compose Notification
              </h2>
              <p style={{ margin: "0.2rem 0 0", fontSize: "0.8rem", color: MUTED }}>
                Select a trip and craft your message
              </p>
            </div>
            <div style={{
              display: "flex", alignItems: "center", gap: "0.4rem",
              fontSize: "0.75rem", color: G, fontWeight: 700,
              background: "rgba(22,163,74,0.08)", padding: "0.3rem 0.75rem",
              borderRadius: 20, border: "1px solid rgba(22,163,74,0.2)",
            }}>
              <Radio size={12} /> Live Broadcast
            </div>
          </div>

          {/* Form body */}
          <form onSubmit={handleFireBroadcast} style={{ padding: "1.75rem", display: "flex", flexDirection: "column", gap: "1.35rem" }}>

            {/* Trip selector */}
            <div>
              <label style={labelStyle}>Trip Package <span style={{ color: "#dc2626" }}>*</span></label>
              <select
                required
                value={selectedTrip}
                onChange={e => setSelectedTrip(e.target.value)}
                style={inputStyle}
                onFocus={focusInput}
                onBlur={blurInput}
              >
                {trips.length === 0
                  ? <option value="">No trips available</option>
                  : trips.map(t => <option key={t.id} value={t.id}>{t.title} ({t.start_date})</option>)
                }
              </select>
            </div>

            {/* Notification title */}
            <div>
              <label style={labelStyle}>Notification Title <span style={{ color: "#dc2626" }}>*</span></label>
              <input
                type="text"
                required
                placeholder="E.g. 🏔️ Kashmir Escape Update"
                value={title}
                onChange={e => setTitle(e.target.value)}
                style={inputStyle}
                onFocus={focusInput}
                onBlur={blurInput}
              />
            </div>

            {/* Message */}
            <div>
              <label style={labelStyle}>Message <span style={{ color: "#dc2626" }}>*</span></label>
              <textarea
                required
                rows={5}
                placeholder="E.g. Flight slots confirmed. Reporting at 08:30 AM at Srinagar Terminal 1..."
                value={description}
                onChange={e => setDescription(e.target.value)}
                style={{ ...inputStyle, resize: "vertical", minHeight: 120 }}
                onFocus={focusInput}
                onBlur={blurInput}
              />
            </div>

            {/* Audience info */}
            <div style={{
              background: "#f0fdf4", border: "1px solid #bbf7d0",
              borderRadius: 12, padding: "0.85rem 1rem",
              display: "flex", gap: "0.75rem", alignItems: "flex-start",
            }}>
              <AlertCircle size={15} style={{ color: G, flexShrink: 0, marginTop: 2 }} />
              <div>
                <div style={{ fontSize: "0.8rem", fontWeight: 700, color: "#166534", marginBottom: "0.2rem" }}>
                  Broadcast Audience
                </div>
                <div style={{ fontSize: "0.78rem", color: "#16a34a" }}>
                  This notification will be sent to all <strong>confirmed passengers</strong> of{" "}
                  <strong>{selectedTripObj?.title || "the selected trip"}</strong> and will appear in their TheesAI feed.
                </div>
              </div>
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={loading || trips.length === 0}
              style={{
                display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem",
                padding: "0.8rem 1.5rem",
                background: (loading || trips.length === 0) ? "#d1fae5" : G,
                color: (loading || trips.length === 0) ? "#6b7280" : "#fff",
                border: "none", borderRadius: 12,
                fontWeight: 800, fontSize: "0.9rem",
                cursor: (loading || trips.length === 0) ? "not-allowed" : "pointer",
                transition: "background 0.18s, transform 0.15s",
                boxShadow: (loading || trips.length === 0) ? "none" : "0 4px 14px rgba(22,163,74,0.25)",
              }}
              onMouseEnter={e => { if (!loading && trips.length > 0) e.currentTarget.style.background = "#15803d"; }}
              onMouseLeave={e => { if (!loading && trips.length > 0) e.currentTarget.style.background = G; }}
            >
              <Send size={16} />
              {loading ? "Sending…" : "Send Broadcast Notification"}
            </button>
          </form>
        </div>

        {/* ── RIGHT: Sent history ──────────────────── */}
        <div style={{ ...bCard, alignSelf: "flex-start" }}>
          {/* Card header */}
          <div style={{
            padding: "1.25rem 1.5rem",
            borderBottom: `1px solid ${BORDER}`,
            display: "flex", alignItems: "center", justifyContent: "space-between",
          }}>
            <h2 style={{ margin: 0, fontSize: "1.05rem", fontWeight: 800, color: NAVY }}>
              Sent Broadcasts
            </h2>
            <Bell size={15} style={{ color: MUTED }} />
          </div>

          {/* List */}
          <div style={{ maxHeight: 500, overflowY: "auto" }}>
            {broadcasts.length === 0 ? (
              <div style={{ padding: "3rem 1.5rem", textAlign: "center" }}>
                <div style={{
                  width: 48, height: 48, borderRadius: "50%",
                  background: BG, border: `1px solid ${BORDER}`,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  margin: "0 auto 1rem",
                }}>
                  <Bell size={20} style={{ color: MUTED }} />
                </div>
                <div style={{ fontWeight: 700, color: NAVY, fontSize: "0.88rem", marginBottom: "0.35rem" }}>
                  No broadcasts yet
                </div>
                <div style={{ fontSize: "0.78rem", color: MUTED }}>
                  Your sent notifications will appear here.
                </div>
              </div>
            ) : (
              broadcasts.map((b, i) => (
                <div key={i} style={{
                  padding: "1rem 1.5rem",
                  borderBottom: i < broadcasts.length - 1 ? `1px solid ${BORDER}` : "none",
                  transition: "background 0.15s",
                }}
                  onMouseEnter={e => e.currentTarget.style.background = BG}
                  onMouseLeave={e => e.currentTarget.style.background = "#fff"}
                >
                  {/* Title row */}
                  <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: "0.5rem", marginBottom: "0.35rem" }}>
                    <span style={{ fontSize: "0.83rem", fontWeight: 700, color: NAVY, lineHeight: 1.3 }}>
                      {b.title}
                    </span>
                    <span style={{
                      display: "flex", alignItems: "center", gap: "0.25rem",
                      fontSize: "0.68rem", color: MUTED, whiteSpace: "nowrap", flexShrink: 0,
                    }}>
                      <Clock size={10} />
                      {b.created_at?.slice(5, 10)}
                    </span>
                  </div>

                  {/* Message */}
                  <p style={{ margin: "0 0 0.5rem", fontSize: "0.8rem", color: "#475569", lineHeight: 1.55 }}>
                    {b.message}
                  </p>

                  {/* Footer */}
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <span style={{ fontSize: "0.7rem", color: MUTED }}>
                      Trip: <span style={{ fontWeight: 600, color: NAVY }}>{b.trip_id}</span>
                    </span>
                    <span style={{
                      display: "inline-flex", alignItems: "center", gap: "0.25rem",
                      background: "rgba(22,163,74,0.1)", color: G,
                      border: "1px solid rgba(22,163,74,0.25)",
                      padding: "0.15rem 0.6rem", borderRadius: 20,
                      fontSize: "0.65rem", fontWeight: 800,
                    }}>
                      <CheckCircle size={9} /> Sent
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <style>{`
        @media (max-width: 768px) {
          .broadcast-layout-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </AdminLayout>
  );
}
