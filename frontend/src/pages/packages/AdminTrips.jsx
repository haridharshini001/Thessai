import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { BACKEND_URL } from "../../lib/api";
import { useAuth } from "../../contexts/AuthContext";
import {
  Briefcase, PlusCircle, Users, TrendingUp, Calendar,
  Edit3, Radio, MapPin, Clock, CheckCircle
} from "lucide-react";
import { toast, Toaster } from "sonner";
import AdminLayout, { MetricCard, Card, SectionHeader, PrimaryBtn, SecondaryBtn, StatusBadge, Spinner, EmptyState, GREEN } from "../../components/admin/AdminLayout";

export default function AdminTrips() {
  const { currentUser } = useAuth();
  const navigate = useNavigate();

  const [trips, setTrips] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState("all");

  useEffect(() => { if (currentUser) fetchOrganizerData(); }, [currentUser]);

  const fetchOrganizerData = async () => {
    setLoading(true);
    try {
      const [tripsRes, bookRes] = await Promise.all([
        fetch(`${BACKEND_URL}/api/trips?organizer_email=${encodeURIComponent(currentUser.email)}`),
        fetch(`${BACKEND_URL}/api/admin/bookings?organizer_email=${encodeURIComponent(currentUser.email)}`)
      ]);
      if (tripsRes.ok) { const d = await tripsRes.json(); setTrips(d.trips || []); }
      if (bookRes.ok)  { const d = await bookRes.json();  setBookings(d.bookings || []); }
    } catch { toast.error("Network error connecting to server"); }
    finally { setLoading(false); }
  };

  const handleModifyStatus = async (tripId, newStatus) => {
    try {
      const res = await fetch(`${BACKEND_URL}/api/trips/${tripId}/status?organizer_email=${encodeURIComponent(currentUser.email)}`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus })
      });
      if (res.ok) { toast.success(`Trip status updated to: ${newStatus}`); fetchOrganizerData(); }
      else { const d = await res.json(); toast.error(d.detail || "Failed to update trip status"); }
    } catch { toast.error("Error updating status"); }
  };

  const handleBroadcast = async (tripId, title) => {
    try {
      const res = await fetch(`${BACKEND_URL}/api/trips/${tripId}/broadcast?organizer_email=${encodeURIComponent(currentUser.email)}`, { method: "POST" });
      if (res.ok) toast.success(`Broadcast notification fired for: ${title}`);
      else { const d = await res.json(); toast.error(d.detail || "Failed to broadcast"); }
    } catch { toast.error("Broadcast failed"); }
  };

  const activeBookings = bookings.filter(b => b.booking_status === "confirmed");
  const totalPassengers = activeBookings.reduce((s, b) => s + (b.passenger_count || 1), 0);
  const totalRevenue = activeBookings.reduce((s, b) => s + (b.total_amount || 0), 0);
  const filteredTrips = filterStatus === "all" ? trips : trips.filter(t => (t.status || "").toLowerCase() === filterStatus);

  const STATUS_FILTERS = ["all", "draft", "published", "completed", "cancelled"];

  return (
    <AdminLayout
      title="Trips"
      subtitle="Manage your organisation's travel packages and itineraries."
      actions={
        <Link to="/admin/create-trip">
          <PrimaryBtn icon={PlusCircle}>Create Trip</PrimaryBtn>
        </Link>
      }
    >
      <Toaster position="top-right" richColors />

      {/* Metric cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "1rem", marginBottom: "1.75rem" }}>
        <MetricCard icon={Briefcase}   label="Total Trips"      value={trips.length}         color={GREEN} />
        <MetricCard icon={CheckCircle} label="Confirmed Bookings" value={activeBookings.length} color="#2563eb" />
        <MetricCard icon={Users}       label="Passengers"       value={totalPassengers}       color="#7c3aed" />
        <MetricCard icon={TrendingUp}  label="Revenue"          value={`₹${totalRevenue.toLocaleString("en-IN")}`} color="#d97706" />
      </div>

      {/* Filter pills + trip grid */}
      <Card>
        <SectionHeader
          title={`My Packages (${filteredTrips.length})`}
          action={
            <div style={{ display: "flex", gap: "0.4rem" }}>
              {STATUS_FILTERS.map(s => (
                <button
                  key={s}
                  onClick={() => setFilterStatus(s)}
                  style={{
                    padding: "0.3rem 0.85rem", borderRadius: "20px", fontSize: "0.73rem",
                    fontWeight: 700, textTransform: "capitalize", cursor: "pointer",
                    border: `1px solid ${filterStatus === s ? GREEN : "#e5e7eb"}`,
                    background: filterStatus === s ? `${GREEN}15` : "transparent",
                    color: filterStatus === s ? GREEN : "#6b7280",
                    transition: "all 0.15s"
                  }}
                >
                  {s}
                </button>
              ))}
            </div>
          }
        />

        <div style={{ padding: "1.25rem" }}>
          {loading ? <Spinner /> : filteredTrips.length === 0 ? (
            <EmptyState icon={Briefcase} title="No trips found" description='Create your first package using the "Create Trip" button above.' />
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(290px, 1fr))", gap: "1.1rem" }}>
              {filteredTrips.map(t => {
                const status = t.status || "draft";
                return (
                  <div key={t.id} style={{
                    border: "1px solid #e5e7eb", borderRadius: "12px",
                    overflow: "hidden", background: "#fff",
                    boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
                    display: "flex", flexDirection: "column",
                    transition: "box-shadow 0.2s, border-color 0.2s"
                  }}
                    onMouseEnter={e => { e.currentTarget.style.boxShadow = "0 4px 16px rgba(0,0,0,0.08)"; e.currentTarget.style.borderColor = "#d1fae5"; }}
                    onMouseLeave={e => { e.currentTarget.style.boxShadow = "0 1px 3px rgba(0,0,0,0.04)"; e.currentTarget.style.borderColor = "#e5e7eb"; }}
                  >
                    {/* Cover image */}
                    <div style={{ height: "160px", position: "relative", overflow: "hidden", background: "#f3f4f6" }}>
                      <img
                        src={t.cover_image || "https://images.unsplash.com/photo-1566837430541-118fa0ef2b77?q=80&w=800"}
                        alt={t.title}
                        style={{ width: "100%", height: "100%", objectFit: "cover" }}
                      />
                      <div style={{ position: "absolute", top: "0.6rem", right: "0.6rem" }}>
                        <StatusBadge status={status} />
                      </div>
                      <div style={{
                        position: "absolute", bottom: "0.6rem", left: "0.6rem",
                        background: "rgba(0,0,0,0.65)", backdropFilter: "blur(4px)",
                        color: "#fbbf24", fontSize: "0.65rem", fontWeight: 700,
                        padding: "0.2rem 0.6rem", borderRadius: "20px", textTransform: "uppercase", letterSpacing: "0.05em"
                      }}>
                        {t.trip_type}
                      </div>
                    </div>

                    {/* Body */}
                    <div style={{ padding: "1rem 1.1rem", flex: 1, display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                      <div>
                        <h3 style={{ margin: 0, fontSize: "0.95rem", fontWeight: 700, color: "#111827" }}>{t.title}</h3>
                        <div style={{ display: "flex", alignItems: "center", gap: "0.35rem", color: "#6b7280", fontSize: "0.75rem", marginTop: "0.25rem" }}>
                          <MapPin size={12} /> {t.start_location}
                        </div>
                      </div>

                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.5rem", fontSize: "0.75rem" }}>
                        {[
                          { icon: Calendar, label: "Date", val: t.start_date },
                          { icon: Clock,    label: "Duration", val: `${t.days}D / ${t.nights}N` },
                          { icon: Users,    label: "Capacity", val: `${t.max_capacity} seats` },
                          { icon: TrendingUp, label: "Booked", val: `${t.booked_count || 0} seats` },
                        ].map(({ icon: Icon, label, val }) => (
                          <div key={label} style={{ background: "#f9fafb", border: "1px solid #f3f4f6", borderRadius: "8px", padding: "0.45rem 0.6rem" }}>
                            <div style={{ display: "flex", alignItems: "center", gap: "0.3rem", color: "#9ca3af", marginBottom: "0.1rem" }}>
                              <Icon size={11} /> <span style={{ fontSize: "0.65rem", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.04em" }}>{label}</span>
                            </div>
                            <div style={{ fontWeight: 700, color: "#111827", fontSize: "0.78rem" }}>{val}</div>
                          </div>
                        ))}
                      </div>

                      {/* Price */}
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", paddingTop: "0.5rem", borderTop: "1px solid #f3f4f6" }}>
                        <div>
                          <div style={{ fontSize: "0.65rem", color: "#9ca3af", textTransform: "uppercase", fontWeight: 600 }}>From</div>
                          <div style={{ fontSize: "1.15rem", fontWeight: 800, color: "#111827" }}>₹{(t.price_adult || 0).toLocaleString("en-IN")}</div>
                        </div>
                        <div style={{ display: "flex", gap: "0.4rem" }}>
                          <SecondaryBtn small icon={Edit3} onClick={() => navigate(`/admin/create-trip?editId=${t.id}`)}>Edit</SecondaryBtn>
                        </div>
                      </div>

                      {/* Status actions */}
                      <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
                        {status !== "published" && (
                          <button onClick={() => handleModifyStatus(t.id, "published")} style={{
                            flex: 1, padding: "0.42rem 0.5rem", borderRadius: "7px", fontSize: "0.72rem", fontWeight: 700,
                            background: "#dcfce7", color: "#166534", border: "1px solid #bbf7d0", cursor: "pointer", transition: "background 0.15s"
                          }} onMouseEnter={e => e.target.style.background = "#bbf7d0"} onMouseLeave={e => e.target.style.background = "#dcfce7"}>
                            ✓ Publish
                          </button>
                        )}
                        {status === "published" && (
                          <button onClick={() => handleModifyStatus(t.id, "completed")} style={{
                            flex: 1, padding: "0.42rem 0.5rem", borderRadius: "7px", fontSize: "0.72rem", fontWeight: 700,
                            background: "#dbeafe", color: "#1d4ed8", border: "1px solid #bfdbfe", cursor: "pointer", transition: "background 0.15s"
                          }}>
                            ● Complete
                          </button>
                        )}
                        {status !== "cancelled" && status !== "completed" && (
                          <button onClick={() => handleModifyStatus(t.id, "cancelled")} style={{
                            flex: 1, padding: "0.42rem 0.5rem", borderRadius: "7px", fontSize: "0.72rem", fontWeight: 700,
                            background: "#fee2e2", color: "#991b1b", border: "1px solid #fecaca", cursor: "pointer", transition: "background 0.15s"
                          }}>
                            ✕ Cancel
                          </button>
                        )}
                      </div>

                      {/* Links row */}
                      <div style={{ display: "flex", gap: "1rem", fontSize: "0.78rem", color: GREEN, fontWeight: 600 }}>
                        <button onClick={() => navigate(`/admin/passengers?tripId=${t.id}`)} style={{ background: "none", border: "none", color: GREEN, cursor: "pointer", fontWeight: 600, fontSize: "0.78rem", padding: 0 }}>
                          👥 Passengers
                        </button>
                        <button onClick={() => navigate(`/admin/bookings?tripId=${t.id}`)} style={{ background: "none", border: "none", color: "#2563eb", cursor: "pointer", fontWeight: 600, fontSize: "0.78rem", padding: 0 }}>
                          📋 Bookings
                        </button>
                        {status === "published" && (
                          <button onClick={() => handleBroadcast(t.id, t.title)} style={{ background: "none", border: "none", color: "#d97706", cursor: "pointer", fontWeight: 600, fontSize: "0.78rem", padding: 0 }}>
                            📡 Broadcast
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </Card>
    </AdminLayout>
  );
}
