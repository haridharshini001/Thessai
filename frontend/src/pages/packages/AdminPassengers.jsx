import React, { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { BACKEND_URL } from "../../lib/api";
import { useAuth } from "../../contexts/AuthContext";
import { Users, Search, Download, X, AlertTriangle } from "lucide-react";
import { toast, Toaster } from "sonner";
import AdminLayout, { Card, SectionHeader, Spinner, EmptyState, FormSelect, PrimaryBtn, GREEN } from "../../components/admin/AdminLayout";

export default function AdminPassengers() {
  const { currentUser } = useAuth();
  const [searchParams] = useSearchParams();
  const tripParam = searchParams.get("tripId");

  const [trips, setTrips] = useState([]);
  const [passengers, setPassengers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedTrip, setSelectedTrip] = useState("");
  const [selectedPassenger, setSelectedPassenger] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => { if (currentUser) fetchTrips(); }, [currentUser]);
  useEffect(() => { if (selectedTrip) fetchPassengersList(); else setPassengers([]); }, [selectedTrip]);

  const fetchTrips = async () => {
    try {
      const res = await fetch(`${BACKEND_URL}/api/trips?organizer_email=${encodeURIComponent(currentUser.email)}`);
      if (res.ok) {
        const data = await res.json();
        const list = data.trips || [];
        setTrips(list);
        if (list.length > 0) {
          const fallback = list.find(t => t.id === tripParam);
          setSelectedTrip(fallback ? fallback.id : list[0].id);
        }
      }
    } catch { toast.error("Failed to load trips"); }
  };

  const fetchPassengersList = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${BACKEND_URL}/api/admin/passengers?trip_id=${selectedTrip}&organizer_email=${encodeURIComponent(currentUser.email)}`);
      if (res.ok) { const d = await res.json(); setPassengers(d.passengers || []); setSelectedPassenger(null); }
      else toast.error("Failed to fetch passenger records");
    } catch { toast.error("Network error"); }
    finally { setLoading(false); }
  };

  const handleDownloadCSV = () => {
    if (passengers.length === 0) { toast.warning("No passengers to export"); return; }
    const tripObj = trips.find(t => t.id === selectedTrip);
    const filename = `${(tripObj?.title || "trip").replace(/[\s,]+/g, "_")}_passengers.csv`;
    const headers = ["Full Name","Age","Gender","Phone","Email","Emergency Contact","Emergency Phone","Emergency Relation","Dietary Preference","Special Requirements","Booking ID","Booking Status"];
    const rows = passengers.map(p => [
      `"${p.full_name||''}"`, p.age||'', `"${p.gender||''}"`, `"${p.phone||''}"`, `"${p.email||''}"`,
      `"${p.emergency_contact_name||''}"`, `"${p.emergency_contact_number||''}"`, `"${p.emergency_contact_relationship||''}"`,
      `"${p.dietary_preference||''}"`, `"${p.special_requirements||''}"`, `"${p.booking_id||''}"`, `"${p.booking_status||''}"`
    ]);
    const csv = [headers.join(","), ...rows.map(r => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    toast.success("Passenger CSV exported!");
  };

  const filtered = passengers.filter(p => {
    const q = searchQuery.toLowerCase();
    return !q || p.full_name?.toLowerCase().includes(q) || p.email?.toLowerCase().includes(q) || p.phone?.toLowerCase().includes(q) || p.booking_id?.toLowerCase().includes(q);
  });

  const selectedTripObj = trips.find(t => t.id === selectedTrip);

  return (
    <AdminLayout
      title="Passengers"
      subtitle="View and manage passenger rosters for your trips."
      actions={
        <PrimaryBtn icon={Download} onClick={handleDownloadCSV}>Export CSV</PrimaryBtn>
      }
    >
      <Toaster position="top-right" richColors />

      {/* Filters */}
      <div style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: "12px", padding: "1rem 1.25rem", marginBottom: "1.25rem", display: "flex", gap: "1rem", flexWrap: "wrap", alignItems: "flex-end", boxShadow: "0 1px 3px rgba(0,0,0,0.04)" }}>
        <div style={{ flex: "1 1 220px" }}>
          <FormSelect label="Select Trip" value={selectedTrip} onChange={e => setSelectedTrip(e.target.value)}>
            {trips.length === 0 ? <option value="">No trips available</option> : trips.map(t => <option key={t.id} value={t.id}>{t.title} ({t.start_date})</option>)}
          </FormSelect>
        </div>
        <div style={{ flex: "1 1 220px" }}>
          <label style={{ fontSize: "0.78rem", fontWeight: 600, color: "#374151", display: "block", marginBottom: "0.35rem" }}>Search Passenger</label>
          <div style={{ position: "relative" }}>
            <Search size={14} style={{ position: "absolute", left: "0.65rem", top: "50%", transform: "translateY(-50%)", color: "#9ca3af" }} />
            <input type="text" placeholder="Name, phone, email..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
              style={{ padding: "0.6rem 0.85rem 0.6rem 2.2rem", border: "1px solid #d1d5db", borderRadius: "8px", fontSize: "0.87rem", color: "#111827", background: "#fff", outline: "none", width: "100%", boxSizing: "border-box" }} />
          </div>
        </div>
        {selectedTripObj && (
          <div style={{ background: `${GREEN}10`, border: `1px solid ${GREEN}30`, borderRadius: "10px", padding: "0.5rem 1rem", fontSize: "0.78rem", color: "#166534" }}>
            <strong>{passengers.length}</strong> passengers for <strong>{selectedTripObj.title}</strong>
          </div>
        )}
      </div>

      {/* Two column: table + detail panel */}
      <div style={{ display: "grid", gridTemplateColumns: selectedPassenger ? "1fr 360px" : "1fr", gap: "1.25rem" }} className="passengers-grid">
        <Card>
          <SectionHeader title={`Passenger Manifest (${filtered.length})`} />
          <div style={{ overflowX: "auto" }}>
            {loading ? <Spinner /> : filtered.length === 0 ? (
              <EmptyState icon={Users} title="No passengers found" description="Select a trip above to view its passenger roster." />
            ) : (
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.83rem" }}>
                <thead>
                  <tr style={{ background: "#f9fafb", borderBottom: "1px solid #f3f4f6" }}>
                    {["#", "Full Name", "Age / Gender", "Contact", "Booking ID", "Needs", "Details"].map(h => (
                      <th key={h} style={{ padding: "0.65rem 1rem", textAlign: "left", fontSize: "0.68rem", fontWeight: 700, color: "#9ca3af", textTransform: "uppercase", letterSpacing: "0.05em", whiteSpace: "nowrap" }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((p, idx) => {
                    const isSelected = selectedPassenger?.booking_id === p.booking_id && selectedPassenger?.full_name === p.full_name;
                    return (
                      <tr key={idx} onClick={() => setSelectedPassenger(isSelected ? null : p)}
                        style={{ borderBottom: "1px solid #f9fafb", cursor: "pointer", background: isSelected ? `${GREEN}08` : "transparent", transition: "background 0.15s" }}
                        onMouseEnter={e => { if (!isSelected) e.currentTarget.style.background = "#f9fafb"; }}
                        onMouseLeave={e => { if (!isSelected) e.currentTarget.style.background = "transparent"; }}>
                        <td style={{ padding: "0.75rem 1rem", color: "#9ca3af", fontSize: "0.75rem" }}>{idx + 1}</td>
                        <td style={{ padding: "0.75rem 1rem" }}>
                          <div style={{ fontWeight: 700, color: "#111827" }}>{p.full_name}</div>
                          <div style={{ fontSize: "0.68rem", color: "#9ca3af", marginTop: "0.1rem" }}>{p.email}</div>
                        </td>
                        <td style={{ padding: "0.75rem 1rem", color: "#374151" }}>{p.age} yrs · {p.gender}</td>
                        <td style={{ padding: "0.75rem 1rem", color: "#374151", fontFamily: "monospace", fontSize: "0.78rem" }}>{p.phone}</td>
                        <td style={{ padding: "0.75rem 1rem", fontFamily: "monospace", fontSize: "0.75rem", color: "#374151", fontWeight: 600 }}>{p.booking_id}</td>
                        <td style={{ padding: "0.75rem 1rem" }}>
                          {p.special_requirements
                            ? <span style={{ background: "#fee2e2", color: "#991b1b", border: "1px solid #fecaca", padding: "0.15rem 0.5rem", borderRadius: "6px", fontSize: "0.68rem", fontWeight: 700 }}>⚠ Yes</span>
                            : <span style={{ color: "#9ca3af", fontSize: "0.75rem" }}>None</span>}
                        </td>
                        <td style={{ padding: "0.75rem 1rem" }}>
                          <span style={{ color: GREEN, fontSize: "0.78rem", fontWeight: 700 }}>View →</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
          {!loading && filtered.length > 0 && (
            <div style={{ padding: "0.65rem 1.25rem", borderTop: "1px solid #f3f4f6", fontSize: "0.75rem", color: "#9ca3af" }}>
              {filtered.length} of {passengers.length} passengers shown
            </div>
          )}
        </Card>

        {/* Detail panel */}
        {selectedPassenger && (
          <Card style={{ height: "fit-content", position: "sticky", top: "76px" }}>
            <div style={{ padding: "1rem 1.25rem", borderBottom: "1px solid #f3f4f6", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <h2 style={{ margin: 0, fontSize: "0.9rem", fontWeight: 700, color: "#111827" }}>Traveller Details</h2>
              <button onClick={() => setSelectedPassenger(null)} style={{ background: "none", border: "1px solid #e5e7eb", borderRadius: "6px", padding: "0.25rem", cursor: "pointer" }}>
                <X size={14} color="#6b7280" />
              </button>
            </div>
            <div style={{ padding: "1.25rem", display: "flex", flexDirection: "column", gap: "1rem" }}>
              {/* Avatar + name */}
              <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                <div style={{ width: "48px", height: "48px", borderRadius: "50%", background: `linear-gradient(135deg, ${GREEN}, #15803d)`, display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontWeight: 800, fontSize: "1.1rem", flexShrink: 0 }}>
                  {selectedPassenger.full_name?.[0]?.toUpperCase() || "P"}
                </div>
                <div>
                  <div style={{ fontWeight: 800, fontSize: "1rem", color: "#111827" }}>{selectedPassenger.full_name}</div>
                  <div style={{ fontSize: "0.75rem", color: "#6b7280" }}>{selectedPassenger.age} yrs · {selectedPassenger.gender}</div>
                </div>
              </div>

              {/* Details grid */}
              {[
                { label: "Phone", val: selectedPassenger.phone },
                { label: "Email", val: selectedPassenger.email },
                { label: "Dietary", val: selectedPassenger.dietary_preference || "Not specified" },
                { label: "Special Needs", val: selectedPassenger.special_requirements || "None" },
                { label: "Booking ID", val: selectedPassenger.booking_id },
              ].map(({ label, val }) => (
                <div key={label}>
                  <div style={{ fontSize: "0.65rem", fontWeight: 700, color: "#9ca3af", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "0.15rem" }}>{label}</div>
                  <div style={{ fontSize: "0.87rem", color: "#111827", fontWeight: 500 }}>{val}</div>
                </div>
              ))}

              {/* Emergency */}
              <div style={{ background: "#fff7ed", border: "1px solid #fed7aa", borderRadius: "10px", padding: "0.85rem 1rem" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", marginBottom: "0.6rem" }}>
                  <AlertTriangle size={13} color="#ea580c" />
                  <span style={{ fontSize: "0.7rem", fontWeight: 700, color: "#9a3412", textTransform: "uppercase", letterSpacing: "0.05em" }}>Emergency Contact</span>
                </div>
                {[
                  { label: "Name", val: selectedPassenger.emergency_contact_name },
                  { label: "Relation", val: selectedPassenger.emergency_contact_relationship },
                  { label: "Phone", val: selectedPassenger.emergency_contact_number },
                ].map(({ label, val }) => (
                  <div key={label} style={{ display: "flex", justifyContent: "space-between", fontSize: "0.8rem", marginBottom: "0.25rem" }}>
                    <span style={{ color: "#9a3412", opacity: 0.7 }}>{label}:</span>
                    <span style={{ fontWeight: 700, color: "#9a3412" }}>{val || "—"}</span>
                  </div>
                ))}
              </div>
            </div>
          </Card>
        )}
      </div>

      <style>{`
        @media (max-width: 768px) { .passengers-grid { grid-template-columns: 1fr !important; } }
      `}</style>
    </AdminLayout>
  );
}
