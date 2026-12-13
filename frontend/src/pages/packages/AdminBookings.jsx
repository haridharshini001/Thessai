import React, { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { BACKEND_URL } from "../../lib/api";
import { useAuth } from "../../contexts/AuthContext";
import { BookOpen, Search, RefreshCw } from "lucide-react";
import { toast, Toaster } from "sonner";
import AdminLayout, { Card, SectionHeader, StatusBadge, Spinner, EmptyState, FormSelect, GREEN } from "../../components/admin/AdminLayout";

export default function AdminBookings() {
  const { currentUser } = useAuth();
  const [searchParams] = useSearchParams();
  const tripParam = searchParams.get("tripId");

  const [bookings, setBookings] = useState([]);
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);

  const [selectedTrip, setSelectedTrip] = useState(tripParam || "All");
  const [bookingFilter, setBookingFilter] = useState("All");
  const [paymentFilter, setPaymentFilter] = useState("All");
  const [searchEmail, setSearchEmail] = useState("");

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
      else toast.error("Failed to load bookings");
    } catch { toast.error("Network error"); }
    finally { setLoading(false); }
  };

  const handleUpdateStatus = async (bookingId, bStatus, pStatus = null) => {
    try {
      const payload = { booking_status: bStatus };
      if (pStatus) payload.payment_status = pStatus;
      const res = await fetch(`${BACKEND_URL}/api/bookings/${bookingId}/status?organizer_email=${encodeURIComponent(currentUser.email)}`, {
        method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload)
      });
      if (res.ok) { toast.success(`Booking ${bookingId} updated`); fetchOrganizerData(); }
      else { const d = await res.json(); toast.error(d.detail || "Failed to update"); }
    } catch { toast.error("Error updating booking"); }
  };

  const filtered = bookings.filter(b => {
    const matchTrip    = selectedTrip === "All" || b.trip_id === selectedTrip;
    const matchBooking = bookingFilter === "All" || b.booking_status?.toLowerCase() === bookingFilter.toLowerCase();
    const matchPayment = paymentFilter === "All" || b.payment_status?.toLowerCase() === paymentFilter.toLowerCase();
    const matchEmail   = !searchEmail || b.user_email?.toLowerCase().includes(searchEmail.toLowerCase());
    return matchTrip && matchBooking && matchPayment && matchEmail;
  });

  const totalRevenue = bookings.filter(b => b.booking_status === "confirmed").reduce((s, b) => s + (b.total_amount || 0), 0);

  return (
    <AdminLayout
      title="Bookings"
      subtitle="Manage reservations received from travellers."
    >
      <Toaster position="top-right" richColors />

      {/* Summary strip */}
      <div style={{ display: "flex", gap: "1rem", marginBottom: "1.25rem", flexWrap: "wrap" }}>
        {[
          { label: "Total Bookings", value: bookings.length, color: "#111827" },
          { label: "Confirmed", value: bookings.filter(b => b.booking_status === "confirmed").length, color: "#166534" },
          { label: "Pending", value: bookings.filter(b => b.booking_status === "pending").length, color: "#854d0e" },
          { label: "Revenue", value: `₹${totalRevenue.toLocaleString("en-IN")}`, color: GREEN },
        ].map(s => (
          <div key={s.label} style={{
            background: "#fff", border: "1px solid #e5e7eb", borderRadius: "10px",
            padding: "0.6rem 1.1rem", minWidth: "120px",
            boxShadow: "0 1px 3px rgba(0,0,0,0.04)"
          }}>
            <div style={{ fontSize: "0.65rem", color: "#9ca3af", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.05em" }}>{s.label}</div>
            <div style={{ fontSize: "1.25rem", fontWeight: 800, color: s.color, marginTop: "0.1rem" }}>{s.value}</div>
          </div>
        ))}
      </div>

      <Card>
        <SectionHeader
          title={`Bookings (${filtered.length})`}
          action={
            <button onClick={fetchOrganizerData} style={{
              display: "flex", alignItems: "center", gap: "0.35rem",
              padding: "0.38rem 0.85rem", background: "transparent",
              border: "1px solid #e5e7eb", borderRadius: "8px",
              color: "#6b7280", fontSize: "0.78rem", fontWeight: 600, cursor: "pointer"
            }}>
              <RefreshCw size={13} /> Refresh
            </button>
          }
        />

        {/* Filters row */}
        <div style={{ padding: "1rem 1.25rem", borderBottom: "1px solid #f3f4f6", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "0.75rem" }}>
          <FormSelect label="Trip" value={selectedTrip} onChange={e => setSelectedTrip(e.target.value)}>
            <option value="All">All Trips</option>
            {trips.map(t => <option key={t.id} value={t.id}>{t.title}</option>)}
          </FormSelect>
          <FormSelect label="Booking Status" value={bookingFilter} onChange={e => setBookingFilter(e.target.value)}>
            <option value="All">All Statuses</option>
            <option value="confirmed">Confirmed</option>
            <option value="pending">Pending</option>
            <option value="cancelled">Cancelled</option>
          </FormSelect>
          <FormSelect label="Payment" value={paymentFilter} onChange={e => setPaymentFilter(e.target.value)}>
            <option value="All">All Payments</option>
            <option value="confirmed">Paid</option>
            <option value="unpaid">Unpaid</option>
            <option value="refunded">Refunded</option>
          </FormSelect>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.35rem" }}>
            <label style={{ fontSize: "0.78rem", fontWeight: 600, color: "#374151" }}>Search Email</label>
            <div style={{ position: "relative" }}>
              <Search size={14} style={{ position: "absolute", left: "0.65rem", top: "50%", transform: "translateY(-50%)", color: "#9ca3af" }} />
              <input
                type="text" placeholder="Search booker email..." value={searchEmail}
                onChange={e => setSearchEmail(e.target.value)}
                style={{
                  padding: "0.6rem 0.85rem 0.6rem 2.2rem",
                  border: "1px solid #d1d5db", borderRadius: "8px",
                  fontSize: "0.87rem", color: "#111827", background: "#fff",
                  outline: "none", width: "100%", boxSizing: "border-box"
                }}
              />
            </div>
          </div>
        </div>

        {/* Table */}
        <div style={{ overflowX: "auto" }}>
          {loading ? <Spinner /> : filtered.length === 0 ? (
            <EmptyState icon={BookOpen} title="No bookings found" description="Try adjusting the filters above." />
          ) : (
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.83rem" }}>
              <thead>
                <tr style={{ background: "#f9fafb", borderBottom: "1px solid #f3f4f6" }}>
                  {["Booking ID", "Trip", "Booker", "Pax", "Amount", "Booking", "Payment", "Actions"].map(h => (
                    <th key={h} style={{ padding: "0.65rem 1rem", textAlign: "left", fontSize: "0.68rem", fontWeight: 700, color: "#9ca3af", textTransform: "uppercase", letterSpacing: "0.05em", whiteSpace: "nowrap" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map(b => (
                  <tr key={b.id} style={{ borderBottom: "1px solid #f9fafb", transition: "background 0.15s" }}
                    onMouseEnter={e => e.currentTarget.style.background = "#f9fafb"}
                    onMouseLeave={e => e.currentTarget.style.background = "transparent"}
                  >
                    <td style={{ padding: "0.75rem 1rem", fontFamily: "monospace", fontSize: "0.78rem", color: "#374151", fontWeight: 600 }}>{b.booking_id}</td>
                    <td style={{ padding: "0.75rem 1rem", maxWidth: "160px" }}>
                      <div style={{ fontWeight: 600, color: "#111827", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{b.trip_title}</div>
                      <div style={{ fontSize: "0.68rem", color: "#9ca3af", marginTop: "0.1rem" }}>{b.created_at?.slice(0, 10)}</div>
                    </td>
                    <td style={{ padding: "0.75rem 1rem", color: "#6b7280", maxWidth: "180px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{b.user_email}</td>
                    <td style={{ padding: "0.75rem 1rem", textAlign: "center", fontWeight: 700, color: "#374151" }}>{b.passenger_count || b.passengers?.length || 1}</td>
                    <td style={{ padding: "0.75rem 1rem", fontWeight: 800, color: "#111827" }}>₹{b.total_amount?.toLocaleString("en-IN")}</td>
                    <td style={{ padding: "0.75rem 1rem" }}><StatusBadge status={b.booking_status} /></td>
                    <td style={{ padding: "0.75rem 1rem" }}><StatusBadge status={b.payment_status || "unpaid"} /></td>
                    <td style={{ padding: "0.75rem 1rem" }}>
                      <div style={{ display: "flex", gap: "0.35rem", justifyContent: "flex-end" }}>
                        {b.booking_status !== "confirmed" && (
                          <button onClick={() => handleUpdateStatus(b.booking_id, "confirmed", "confirmed")}
                            style={{ padding: "0.3rem 0.7rem", background: "#dcfce7", color: "#166534", border: "1px solid #bbf7d0", borderRadius: "6px", fontSize: "0.72rem", fontWeight: 700, cursor: "pointer" }}>
                            ✓ Confirm
                          </button>
                        )}
                        {b.booking_status !== "cancelled" && (
                          <button onClick={() => handleUpdateStatus(b.booking_id, "cancelled", "refunded")}
                            style={{ padding: "0.3rem 0.7rem", background: "#fee2e2", color: "#991b1b", border: "1px solid #fecaca", borderRadius: "6px", fontSize: "0.72rem", fontWeight: 700, cursor: "pointer" }}>
                            ✕ Cancel
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {!loading && filtered.length > 0 && (
          <div style={{ padding: "0.75rem 1.25rem", borderTop: "1px solid #f3f4f6", fontSize: "0.75rem", color: "#9ca3af" }}>
            Showing {filtered.length} of {bookings.length} bookings
          </div>
        )}
      </Card>
    </AdminLayout>
  );
}
