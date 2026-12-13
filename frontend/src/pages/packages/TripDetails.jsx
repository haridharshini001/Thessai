import React, { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { BACKEND_URL } from "../../lib/api";
import { useAuth } from "../../contexts/AuthContext";
import { 
  MapPin, Calendar, Clock, Users, Shield, 
  Check, X, Truck, Home, HelpCircle, UserPlus, Info, 
  Trash2, ChevronRight, CheckCircle2, Leaf, ArrowLeft
} from "lucide-react";
import { toast, Toaster } from "sonner";
import { speakNotification } from "../../lib/notificationVoice";

/* ─── scoped design tokens ─────────────────────────────────────── */
const T = {
  navy:    "#0f172a",
  navyMid: "#1e293b",
  green:   "#16a34a",
  greenLt: "#dcfce7",
  greenBd: "#bbf7d0",
  gold:    "#ca8a04",
  goldLt:  "#fef9c3",
  white:   "#ffffff",
  bg:      "#f8fafc",
  cardBg:  "#ffffff",
  border:  "#e2e8f0",
  muted:   "#64748b",
  text:    "#0f172a",
  red:     "#dc2626",
  redLt:   "#fee2e2",
};

const card = {
  background: T.cardBg,
  border: `1px solid ${T.border}`,
  borderRadius: "20px",
  boxShadow: "0 2px 12px rgba(15,23,42,0.06)",
  overflow: "hidden",
};

const inputCls = 
  "w-full border border-slate-200 rounded-xl py-2.5 px-3.5 text-sm text-slate-800 " +
  "focus:border-green-500 focus:ring-2 focus:ring-green-100 focus:outline-none " +
  "bg-white placeholder-slate-400 transition-all";

const labelCls = "block text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1.5";

export default function TripDetails() {
  const { tripId } = useParams();
  const { currentUser } = useAuth();
  const navigate = useNavigate();

  const [trip, setTrip] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isBookingOpen, setIsBookingOpen] = useState(false);
  const [bookingStep, setBookingStep] = useState(1);
  const [passengers, setPassengers] = useState([]);
  const [confirmedBooking, setConfirmedBooking] = useState(null);
  const [imgError, setImgError] = useState(false);

  useEffect(() => { fetchTripDetails(); }, [tripId]);

  useEffect(() => {
    if (isBookingOpen && passengers.length === 0 && currentUser) {
      setPassengers([{
        full_name: currentUser.displayName || currentUser.email.split("@")[0],
        age: currentUser.age || 25,
        gender: currentUser.gender || "Male",
        phone: currentUser.phone || "",
        email: currentUser.email || "",
        emergency_contact_name: currentUser.emergency_contact_name || "",
        emergency_contact_number: currentUser.emergency_contact_number || "",
        emergency_contact_relationship: currentUser.emergency_contact_relationship || "",
        special_requirements: "",
        dietary_preference: "None",
      }]);
    }
  }, [isBookingOpen, currentUser]);

  const fetchTripDetails = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${BACKEND_URL}/api/trips/${tripId}`);
      if (res.ok) { const data = await res.json(); setTrip(data.trip); }
      else { toast.error("Trip package not found"); navigate("/trips"); }
    } catch (err) { console.error(err); toast.error("Could not fetch trip details"); }
    finally { setLoading(false); }
  };

  const handleAddPassenger = () => {
    setPassengers([...passengers, {
      full_name: "", age: "", gender: "Male", phone: "", email: "",
      emergency_contact_name: "", emergency_contact_number: "",
      emergency_contact_relationship: "", special_requirements: "", dietary_preference: "None",
    }]);
  };

  const handleRemovePassenger = (index) => {
    if (index === 0) { toast.warning("Primary booker cannot be removed"); return; }
    const copy = [...passengers]; copy.splice(index, 1); setPassengers(copy);
  };

  const handleFieldChange = (index, field, value) => {
    const copy = [...passengers]; copy[index][field] = value; setPassengers(copy);
  };

  const calculateBookingTotal = () => {
    if (!trip) return 0;
    let total = 0;
    passengers.forEach(p => {
      const age = parseInt(p.age || 25);
      if (age < 2) total += trip.price_infant || 5000;
      else if (age < 12) total += trip.price_child || 18999;
      else total += trip.price_adult || 24999;
    });
    return Math.max(0, total + (trip.taxes || 0) + (trip.additional_fees || 0) - (trip.discount || 0));
  };

  const handleReviewStep = (e) => {
    e.preventDefault();
    for (let i = 0; i < passengers.length; i++) {
      const p = passengers[i];
      if (!p.full_name || !p.age || !p.gender || !p.phone) {
        toast.error(`Complete basic details for Passenger #${i + 1}`); return;
      }
      if (!p.emergency_contact_name || !p.emergency_contact_number || !p.emergency_contact_relationship) {
        toast.error(`Complete emergency contact for Passenger #${i + 1}`); return;
      }
      const phoneRegex = /^[+]?[0-9\s\-()]{7,20}$/;
      if (!phoneRegex.test(p.phone)) { toast.error(`Invalid phone for Passenger #${i + 1}`); return; }
      if (!phoneRegex.test(p.emergency_contact_number)) { toast.error(`Invalid emergency phone for Passenger #${i + 1}`); return; }
    }
    setBookingStep(2);
  };

  const handleConfirmReservation = async () => {
    if (!currentUser) { toast.error("Please login to book"); return; }
    try {
      const payload = {
        trip_id: tripId, user_email: currentUser.email,
        passengers: passengers.map(p => ({ ...p, age: parseInt(p.age) })),
        total_amount: calculateBookingTotal(),
      };
      const res = await fetch(`${BACKEND_URL}/api/bookings`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const data = await res.json();
        setConfirmedBooking(data.booking);
        setBookingStep(3);
        const voiceLanguage = currentUser.preferredLanguage || "English";
        speakNotification(`Booking submitted for ${trip.title}! Booking ID: ${data.booking.booking_id}.`, voiceLanguage);
        toast.success("Booking confirmed!");
      } else {
        const errData = await res.json();
        toast.error(errData.detail || "Booking failed");
      }
    } catch (err) { console.error(err); toast.error("Network error during booking"); }
  };

  /* ── Loading ─────────────────────────────── */
  if (loading) return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: T.bg }}>
      <div className="text-center">
        <div className="w-10 h-10 border-2 border-t-transparent rounded-full animate-spin mx-auto mb-4"
          style={{ borderColor: T.green, borderTopColor: "transparent" }} />
        <p className="text-sm font-medium" style={{ color: T.muted }}>Loading trip details…</p>
      </div>
    </div>
  );

  if (!trip) return null;

  const totalSeats = trip.max_capacity || 30;
  const seatsLeft = trip.available_seats !== undefined ? trip.available_seats : totalSeats;
  const isSoldOut = seatsLeft <= 0;

  const availBadge = isSoldOut
    ? { label: "Sold Out", bg: T.redLt, color: T.red }
    : seatsLeft <= 5
    ? { label: "Filling Fast", bg: "#fff7ed", color: "#c2410c" }
    : { label: "Available", bg: T.greenLt, color: T.green };

  const coverFallback =
    "https://images.unsplash.com/photo-1566837430541-118fa0ef2b77?q=80&w=1200";

  /* ── Steps indicator ─────────────────────── */
  const StepDot = ({ n, label }) => {
    const active = bookingStep >= n;
    return (
      <div className="flex items-center gap-1.5">
        <div style={{
          width: 24, height: 24, borderRadius: "50%",
          background: active ? T.green : T.border,
          color: active ? "#fff" : T.muted,
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: "0.7rem", fontWeight: 700, transition: "all 0.2s",
        }}>{n}</div>
        <span style={{ fontSize: "0.78rem", fontWeight: 600, color: active ? T.green : T.muted }}>{label}</span>
      </div>
    );
  };

  /* ─────────────────────────────────────────── RENDER ── */
  return (
    <div style={{ minHeight: "100vh", background: T.bg, color: T.text, paddingTop: "80px", paddingBottom: "64px" }}>
      <Toaster position="top-right" richColors />

      <div style={{ maxWidth: 1200, margin: "0 auto", padding: "0 1.25rem" }}>

        {/* Back link */}
        <div style={{ marginBottom: "1.25rem" }}>
          <Link to="/trips" style={{
            display: "inline-flex", alignItems: "center", gap: "0.4rem",
            fontSize: "0.8rem", fontWeight: 600, color: T.muted,
            textDecoration: "none", transition: "color 0.15s",
          }}
            onMouseEnter={e => e.currentTarget.style.color = T.green}
            onMouseLeave={e => e.currentTarget.style.color = T.muted}
          >
            <ArrowLeft size={15} /> Back to Marketplace
          </Link>
        </div>

        {/* ── HERO CARD ──────────────────────────────── */}
        <div style={{ ...card, marginBottom: "1.75rem" }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr" }} className="trip-hero-grid">

            {/* Image */}
            <div style={{ position: "relative", minHeight: 360, background: "#e2e8f0", overflow: "hidden" }}>
              <img
                src={(!imgError && trip.cover_image) ? trip.cover_image : coverFallback}
                alt={trip.title}
                onError={() => setImgError(true)}
                style={{ width: "100%", height: "100%", objectFit: "cover", display: "block", minHeight: 360 }}
              />
              {/* trip type badge over image */}
              <div style={{
                position: "absolute", top: 14, left: 14,
                background: "rgba(15,23,42,0.75)", backdropFilter: "blur(6px)",
                color: "#fbbf24", fontSize: "0.65rem", fontWeight: 800,
                padding: "0.25rem 0.75rem", borderRadius: 20,
                textTransform: "uppercase", letterSpacing: "0.06em",
              }}>
                {trip.trip_type}
              </div>
            </div>

            {/* Info panel */}
            <div style={{ padding: "2rem 2.25rem", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
              <div>
                {/* Badges */}
                <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", marginBottom: "1rem" }}>
                  <span style={{
                    padding: "0.3rem 0.85rem", borderRadius: 20, fontSize: "0.72rem", fontWeight: 700,
                    background: availBadge.bg, color: availBadge.color, border: `1px solid ${availBadge.color}40`,
                  }}>
                    {availBadge.label}
                  </span>
                  {trip.sustainability?.shared_transportation && (
                    <span style={{
                      padding: "0.3rem 0.85rem", borderRadius: 20, fontSize: "0.72rem", fontWeight: 700,
                      background: T.greenLt, color: T.green, border: `1px solid ${T.greenBd}`,
                      display: "flex", alignItems: "center", gap: "0.3rem",
                    }}>
                      <Leaf size={11} /> Sustainable Trip
                    </span>
                  )}
                </div>

                <h1 style={{ fontSize: "1.9rem", fontWeight: 800, color: T.navy, lineHeight: 1.2, margin: "0 0 0.5rem" }}>
                  {trip.title}
                </h1>
                <p style={{ fontSize: "0.9rem", color: T.muted, marginBottom: "0.5rem" }}>
                  {trip.short_description}
                </p>
                <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", fontSize: "0.8rem", color: T.gold, fontWeight: 600 }}>
                  <MapPin size={13} />
                  {trip.start_location}
                </div>

                {/* Meta grid */}
                <div style={{
                  display: "grid", gridTemplateColumns: "1fr 1fr 1fr",
                  gap: "0.75rem", borderTop: `1px solid ${T.border}`,
                  paddingTop: "1.25rem", marginTop: "1.25rem",
                }} className="trip-meta-grid">
                  {[
                    { icon: <Clock size={14} style={{ color: T.muted }} />, label: "Duration", val: `${trip.days}D / ${trip.nights}N` },
                    { icon: <Calendar size={14} style={{ color: T.muted }} />, label: "Departure", val: trip.start_date },
                    { icon: <Users size={14} style={{ color: T.muted }} />, label: "Seats Left", val: `${seatsLeft} / ${totalSeats}` },
                  ].map(m => (
                    <div key={m.label}>
                      <div style={{ fontSize: "0.65rem", fontWeight: 700, color: T.muted, textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: "0.3rem" }}>
                        {m.label}
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.35rem", fontWeight: 700, fontSize: "0.85rem", color: T.navy }}>
                        {m.icon} {m.val}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Price + CTA */}
              <div style={{ borderTop: `1px solid ${T.border}`, paddingTop: "1.25rem", marginTop: "1.25rem", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <div>
                  <div style={{ fontSize: "0.65rem", fontWeight: 700, color: T.muted, textTransform: "uppercase", letterSpacing: "0.06em" }}>
                    Starting from
                  </div>
                  <div style={{ fontSize: "1.75rem", fontWeight: 900, color: T.navy }}>
                    ₹{trip.price_adult?.toLocaleString("en-IN")}
                    <span style={{ fontSize: "0.78rem", fontWeight: 500, color: T.muted }}> / adult</span>
                  </div>
                </div>

                {isSoldOut ? (
                  <button disabled style={{
                    padding: "0.75rem 1.5rem", background: "#fee2e2", color: T.red,
                    border: `1px solid #fecaca`, borderRadius: 12, fontWeight: 700,
                    fontSize: "0.85rem", cursor: "not-allowed",
                  }}>
                    Sold Out
                  </button>
                ) : (
                  <button
                    onClick={() => {
                      if (!currentUser) { toast.error("Please login first!"); navigate("/login"); }
                      else { setIsBookingOpen(true); }
                    }}
                    style={{
                      padding: "0.75rem 1.75rem", background: T.green, color: "#fff",
                      border: "none", borderRadius: 12, fontWeight: 800, fontSize: "0.9rem",
                      cursor: "pointer", transition: "background 0.18s, transform 0.15s",
                      boxShadow: "0 4px 16px rgba(22,163,74,0.25)",
                    }}
                    onMouseEnter={e => { e.currentTarget.style.background = "#15803d"; e.currentTarget.style.transform = "translateY(-1px)"; }}
                    onMouseLeave={e => { e.currentTarget.style.background = T.green; e.currentTarget.style.transform = "translateY(0)"; }}
                  >
                    Book This Trip
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* ── BODY: trip info OR booking wizard ── */}
        {!isBookingOpen ? (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 340px", gap: "1.5rem" }} className="trip-body-grid">

            {/* Left column */}
            <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>

              {/* About */}
              <section style={card}>
                <div style={{ padding: "1.5rem 1.75rem" }}>
                  <h2 style={{ margin: "0 0 1rem", fontSize: "1.1rem", fontWeight: 800, color: T.navy, display: "flex", alignItems: "center", gap: "0.5rem" }}>
                    <Info size={18} style={{ color: T.green }} /> About This Trip
                  </h2>
                  <p style={{ fontSize: "0.9rem", color: "#475569", lineHeight: 1.8, margin: 0, whiteSpace: "pre-wrap" }}>
                    {trip.description}
                  </p>
                </div>
              </section>

              {/* Places Covered */}
              {trip.destinations?.length > 0 && (
                <section style={card}>
                  <div style={{ padding: "1.5rem 1.75rem" }}>
                    <h2 style={{ margin: "0 0 1.25rem", fontSize: "1.1rem", fontWeight: 800, color: T.navy, display: "flex", alignItems: "center", gap: "0.5rem" }}>
                      <MapPin size={18} style={{ color: T.green }} /> Places Covered
                    </h2>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.85rem" }}>
                      {trip.destinations.map((d, i) => (
                        <div key={i} style={{
                          display: "flex", gap: "0.85rem", padding: "0.85rem",
                          background: "#f8fafc", border: `1px solid ${T.border}`,
                          borderRadius: 14, alignItems: "flex-start",
                        }}>
                          <div style={{ width: 64, height: 48, borderRadius: 10, overflow: "hidden", background: "#e2e8f0", flexShrink: 0 }}>
                            <img
                              src={d.image || "https://images.unsplash.com/photo-1595815771614-ade9d652a65d?q=80&w=400"}
                              alt={d.name}
                              style={{ width: "100%", height: "100%", objectFit: "cover" }}
                            />
                          </div>
                          <div>
                            <div style={{ fontSize: "0.83rem", fontWeight: 700, color: T.navy }}>{i + 1}. {d.name}</div>
                            {d.description && <div style={{ fontSize: "0.72rem", color: T.muted, marginTop: "0.2rem", lineHeight: 1.5 }}>{d.description}</div>}
                            {d.duration && <div style={{ fontSize: "0.68rem", color: T.gold, fontWeight: 600, marginTop: "0.2rem" }}>⏱ {d.duration}</div>}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </section>
              )}

              {/* Day-wise Itinerary */}
              {trip.itinerary?.length > 0 && (
                <section style={card}>
                  <div style={{ padding: "1.5rem 1.75rem" }}>
                    <h2 style={{ margin: "0 0 1.5rem", fontSize: "1.1rem", fontWeight: 800, color: T.navy, display: "flex", alignItems: "center", gap: "0.5rem" }}>
                      <Calendar size={18} style={{ color: T.green }} /> Day-wise Itinerary
                    </h2>
                    <div style={{ position: "relative" }}>
                      {/* vertical line */}
                      <div style={{ position: "absolute", left: 12, top: 4, bottom: 4, width: 2, background: T.border }} />
                      <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
                        {trip.itinerary.map((day, idx) => (
                          <div key={idx} style={{ display: "flex", gap: "1rem", paddingLeft: "0.5rem" }}>
                            {/* dot */}
                            <div style={{
                              width: 26, height: 26, borderRadius: "50%", background: T.green,
                              color: "#fff", fontSize: "0.68rem", fontWeight: 800,
                              display: "flex", alignItems: "center", justifyContent: "center",
                              flexShrink: 0, boxShadow: "0 2px 8px rgba(22,163,74,0.3)",
                            }}>
                              {day.day_number}
                            </div>
                            <div style={{
                              flex: 1, background: "#f8fafc", border: `1px solid ${T.border}`,
                              borderRadius: 14, padding: "1rem 1.1rem",
                            }}>
                              <div style={{ fontWeight: 800, color: T.navy, fontSize: "0.9rem", marginBottom: "0.35rem" }}>
                                Day {day.day_number} — {day.title}
                              </div>
                              <p style={{ fontSize: "0.82rem", color: "#475569", margin: "0 0 0.5rem", lineHeight: 1.65 }}>{day.description}</p>
                              {((day.meals?.length > 0) || (day.activities?.length > 0)) && (
                                <div style={{ display: "flex", flexWrap: "wrap", gap: "1rem", fontSize: "0.72rem", color: T.muted, paddingTop: "0.5rem", borderTop: `1px solid ${T.border}` }}>
                                  {day.meals?.length > 0 && <span><strong style={{ color: T.navy }}>Meals:</strong> {day.meals.join(", ")}</span>}
                                  {day.activities?.length > 0 && <span><strong style={{ color: T.navy }}>Activities:</strong> {day.activities.join(", ")}</span>}
                                </div>
                              )}
                              {day.notes && <p style={{ fontSize: "0.72rem", color: T.muted, fontStyle: "italic", margin: "0.5rem 0 0" }}>💡 {day.notes}</p>}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </section>
              )}
            </div>

            {/* Right sidebar */}
            <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>

              {/* Inclusions & Exclusions */}
              <section style={card}>
                <div style={{ padding: "1.5rem 1.5rem" }}>
                  <h3 style={{ margin: "0 0 0.85rem", fontSize: "0.85rem", fontWeight: 800, color: T.green, textTransform: "uppercase", letterSpacing: "0.06em", display: "flex", alignItems: "center", gap: "0.4rem" }}>
                    <CheckCircle2 size={15} /> Included in Package
                  </h3>
                  <ul style={{ listStyle: "none", margin: "0 0 1.25rem", padding: 0, display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                    {trip.inclusions?.map((inc, i) => (
                      <li key={i} style={{ display: "flex", gap: "0.5rem", fontSize: "0.82rem", color: "#374151", alignItems: "flex-start" }}>
                        <span style={{ color: T.green, fontWeight: 800, flexShrink: 0, marginTop: "0.1rem" }}>✓</span>
                        <span>{inc}</span>
                      </li>
                    ))}
                  </ul>

                  <h3 style={{ margin: "0 0 0.85rem", fontSize: "0.85rem", fontWeight: 800, color: "#dc2626", textTransform: "uppercase", letterSpacing: "0.06em", display: "flex", alignItems: "center", gap: "0.4rem", borderTop: `1px solid ${T.border}`, paddingTop: "1rem" }}>
                    <X size={15} /> Not Included
                  </h3>
                  <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                    {trip.exclusions?.map((exc, i) => (
                      <li key={i} style={{ display: "flex", gap: "0.5rem", fontSize: "0.82rem", color: "#374151", alignItems: "flex-start" }}>
                        <span style={{ color: "#dc2626", fontWeight: 800, flexShrink: 0, marginTop: "0.1rem" }}>✕</span>
                        <span>{exc}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </section>

              {/* Transportation */}
              <section style={card}>
                <div style={{ padding: "1.25rem 1.5rem" }}>
                  <h3 style={{ margin: "0 0 0.85rem", fontSize: "0.85rem", fontWeight: 800, color: T.navy, display: "flex", alignItems: "center", gap: "0.4rem" }}>
                    <Truck size={14} style={{ color: T.gold }} /> Transportation
                  </h3>
                  {[
                    ["Class", trip.transportation?.vehicle_type || "Shared AC Bus"],
                    ["Pickup", trip.transportation?.pickup || "Airport Hub"],
                    ["Drop", trip.transportation?.drop || "Airport Hub"],
                    ["Local Transit", trip.transportation?.local_transport || "Group Coach"],
                  ].map(([k, v]) => (
                    <div key={k} style={{ display: "flex", justifyContent: "space-between", fontSize: "0.8rem", padding: "0.35rem 0", borderBottom: `1px solid #f1f5f9` }}>
                      <span style={{ color: T.muted }}>{k}</span>
                      <span style={{ fontWeight: 600, color: T.navy }}>{v}</span>
                    </div>
                  ))}
                </div>
              </section>

              {/* Accommodation */}
              <section style={card}>
                <div style={{ padding: "1.25rem 1.5rem" }}>
                  <h3 style={{ margin: "0 0 0.85rem", fontSize: "0.85rem", fontWeight: 800, color: T.navy, display: "flex", alignItems: "center", gap: "0.4rem" }}>
                    <Home size={14} style={{ color: T.gold }} /> Accommodation
                  </h3>
                  {[
                    ["Hotel", trip.accommodation?.hotel_name || "Eco Resort"],
                    ["Room Type", trip.accommodation?.room_type || "Deluxe Double"],
                    ["Nights", `${trip.accommodation?.nights || trip.nights} Nights`],
                    ["Meal Plan", trip.accommodation?.meal_plan || "Breakfast & Dinner"],
                  ].map(([k, v]) => (
                    <div key={k} style={{ display: "flex", justifyContent: "space-between", fontSize: "0.8rem", padding: "0.35rem 0", borderBottom: `1px solid #f1f5f9` }}>
                      <span style={{ color: T.muted }}>{k}</span>
                      <span style={{ fontWeight: 600, color: T.navy }}>{v}</span>
                    </div>
                  ))}
                </div>
              </section>

              {/* Guidelines */}
              <section style={card}>
                <div style={{ padding: "1.25rem 1.5rem" }}>
                  <h3 style={{ margin: "0 0 0.85rem", fontSize: "0.85rem", fontWeight: 800, color: T.navy, display: "flex", alignItems: "center", gap: "0.4rem" }}>
                    <HelpCircle size={14} style={{ color: T.gold }} /> Important Guidelines
                  </h3>
                  {[
                    ["Booking Deadline", trip.booking_deadline],
                    ["Luggage Notes", trip.things_to_carry],
                    ["Cancellation Policy", trip.cancellation_policy],
                  ].filter(([, v]) => v).map(([k, v]) => (
                    <div key={k} style={{ marginBottom: "0.85rem" }}>
                      <div style={{ fontSize: "0.72rem", fontWeight: 700, color: T.navy, marginBottom: "0.2rem" }}>{k}</div>
                      <div style={{ fontSize: "0.8rem", color: "#475569", lineHeight: 1.6 }}>{v}</div>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          </div>
        ) : (

          /* ── BOOKING WIZARD ──────────────────── */
          <div style={{ maxWidth: 740, margin: "0 auto" }}>
            <div style={{ ...card, padding: "2rem 2.25rem" }}>

              {/* Wizard header */}
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "1.75rem", paddingBottom: "1.25rem", borderBottom: `1px solid ${T.border}` }}>
                <h2 style={{ margin: 0, fontSize: "1.15rem", fontWeight: 800, color: T.navy }}>
                  Trip Reservation
                </h2>
                <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                  <StepDot n={1} label="Passengers" />
                  <ChevronRight size={14} style={{ color: T.border }} />
                  <StepDot n={2} label="Review" />
                  <ChevronRight size={14} style={{ color: T.border }} />
                  <StepDot n={3} label="Confirmed" />
                </div>
              </div>

              {/* ── STEP 1: PASSENGERS ── */}
              {bookingStep === 1 && (
                <form onSubmit={handleReviewStep} style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
                  {/* Pricing info banner */}
                  <div style={{
                    background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: 12,
                    padding: "0.85rem 1.1rem", display: "flex", gap: "0.75rem", alignSelf: "flex-start", width: "100%", boxSizing: "border-box",
                  }}>
                    <Info size={16} style={{ color: T.green, flexShrink: 0, marginTop: 2 }} />
                    <div>
                      <div style={{ fontSize: "0.82rem", fontWeight: 700, color: T.navy, marginBottom: "0.2rem" }}>Pricing Breakdown</div>
                      <div style={{ fontSize: "0.78rem", color: "#166534" }}>
                        Adult (12+): ₹{trip.price_adult} · Child (2–11): ₹{trip.price_child} · Infant (&lt;2): ₹{trip.price_infant}
                      </div>
                      {(trip.taxes > 0 || trip.discount > 0) && (
                        <div style={{ fontSize: "0.75rem", color: "#16a34a", marginTop: "0.2rem" }}>
                          GST/Taxes: +₹{trip.taxes} &nbsp;·&nbsp; Discount: -₹{trip.discount}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Passenger cards */}
                  {passengers.map((p, index) => (
                    <div key={index} style={{
                      background: "#f8fafc", border: `1px solid ${T.border}`,
                      borderRadius: 16, padding: "1.5rem",
                    }}>
                      {/* Header */}
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.1rem", paddingBottom: "0.85rem", borderBottom: `1px solid ${T.border}` }}>
                        <span style={{ fontSize: "0.85rem", fontWeight: 800, color: T.navy }}>
                          {index === 0 ? "👤 Primary Booker" : `👤 Passenger #${index + 1}`}
                        </span>
                        {index > 0 && (
                          <button type="button" onClick={() => handleRemovePassenger(index)} style={{
                            background: "none", border: "none", cursor: "pointer",
                            display: "flex", alignItems: "center", gap: "0.3rem",
                            fontSize: "0.75rem", fontWeight: 600, color: T.red,
                          }}>
                            <Trash2 size={13} /> Remove
                          </button>
                        )}
                      </div>

                      {/* Fields grid */}
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
                        <div style={{ gridColumn: "1 / -1" }}>
                          <label className={labelCls}>Full Name *</label>
                          <input className={inputCls} type="text" required placeholder="As in Govt ID"
                            value={p.full_name} onChange={e => handleFieldChange(index, "full_name", e.target.value)} />
                        </div>
                        <div>
                          <label className={labelCls}>Age *</label>
                          <input className={inputCls} type="number" required placeholder="Age"
                            value={p.age} onChange={e => handleFieldChange(index, "age", e.target.value)} />
                        </div>
                        <div>
                          <label className={labelCls}>Gender *</label>
                          <select className={inputCls} value={p.gender} onChange={e => handleFieldChange(index, "gender", e.target.value)}>
                            <option value="Male">Male</option>
                            <option value="Female">Female</option>
                            <option value="Non-Binary">Non-Binary</option>
                          </select>
                        </div>
                        <div>
                          <label className={labelCls}>Phone Number *</label>
                          <input className={inputCls} type="tel" required placeholder="Mobile number"
                            value={p.phone} onChange={e => handleFieldChange(index, "phone", e.target.value)} />
                        </div>
                        <div>
                          <label className={labelCls}>Email Address</label>
                          <input className={inputCls} type="email" placeholder="Email"
                            value={p.email} onChange={e => handleFieldChange(index, "email", e.target.value)} />
                        </div>
                      </div>

                      {/* Emergency */}
                      <div style={{ marginTop: "1rem", paddingTop: "1rem", borderTop: `1px solid ${T.border}` }}>
                        <div style={{ fontSize: "0.72rem", fontWeight: 700, color: T.muted, textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: "0.75rem" }}>
                          Emergency Contact
                        </div>
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "0.85rem" }}>
                          <div>
                            <label className={labelCls}>Contact Name *</label>
                            <input className={inputCls} type="text" required placeholder="Name"
                              value={p.emergency_contact_name} onChange={e => handleFieldChange(index, "emergency_contact_name", e.target.value)} />
                          </div>
                          <div>
                            <label className={labelCls}>Relation *</label>
                            <input className={inputCls} type="text" required placeholder="Relationship"
                              value={p.emergency_contact_relationship} onChange={e => handleFieldChange(index, "emergency_contact_relationship", e.target.value)} />
                          </div>
                          <div>
                            <label className={labelCls}>Phone *</label>
                            <input className={inputCls} type="tel" required placeholder="Phone"
                              value={p.emergency_contact_number} onChange={e => handleFieldChange(index, "emergency_contact_number", e.target.value)} />
                          </div>
                        </div>
                      </div>

                      {/* Optional */}
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem", marginTop: "1rem" }}>
                        <div>
                          <label className={labelCls}>Dietary Preference</label>
                          <input className={inputCls} type="text" placeholder="E.g. Veg, Jain (Optional)"
                            value={p.dietary_preference} onChange={e => handleFieldChange(index, "dietary_preference", e.target.value)} />
                        </div>
                        <div>
                          <label className={labelCls}>Special Requirements</label>
                          <input className={inputCls} type="text" placeholder="E.g. Wheelchair (Optional)"
                            value={p.special_requirements} onChange={e => handleFieldChange(index, "special_requirements", e.target.value)} />
                        </div>
                      </div>
                    </div>
                  ))}

                  {/* Actions */}
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingTop: "0.5rem" }}>
                    <button type="button" onClick={() => { setIsBookingOpen(false); setPassengers([]); }}
                      style={{ padding: "0.65rem 1.25rem", background: "#fff", border: `1px solid ${T.border}`, borderRadius: 10, fontWeight: 600, fontSize: "0.82rem", cursor: "pointer", color: T.muted }}>
                      Cancel
                    </button>
                    <div style={{ display: "flex", gap: "0.7rem" }}>
                      <button type="button" onClick={handleAddPassenger}
                        style={{ padding: "0.65rem 1.1rem", background: T.greenLt, border: `1px solid ${T.greenBd}`, borderRadius: 10, fontWeight: 700, fontSize: "0.82rem", cursor: "pointer", color: T.green, display: "flex", alignItems: "center", gap: "0.4rem" }}>
                        <UserPlus size={14} /> Add Passenger
                      </button>
                      <button type="submit"
                        style={{ padding: "0.65rem 1.5rem", background: T.green, border: "none", borderRadius: 10, fontWeight: 800, fontSize: "0.85rem", cursor: "pointer", color: "#fff", display: "flex", alignItems: "center", gap: "0.4rem" }}>
                        Proceed to Review <ChevronRight size={14} />
                      </button>
                    </div>
                  </div>
                </form>
              )}

              {/* ── STEP 2: REVIEW ── */}
              {bookingStep === 2 && (
                <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
                  {/* Summary card */}
                  <div style={{ background: "#f8fafc", border: `1px solid ${T.border}`, borderRadius: 16, padding: "1.5rem" }}>
                    <h3 style={{ margin: "0 0 1rem", fontSize: "0.95rem", fontWeight: 800, color: T.navy }}>Booking Summary</h3>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem 1.5rem", fontSize: "0.83rem" }}>
                      {[
                        ["Trip", trip.title],
                        ["Dates", `${trip.start_date} – ${trip.end_date}`],
                        ["Duration", `${trip.days} Days / ${trip.nights} Nights`],
                        ["Reporting", `${trip.reporting_time} at ${trip.start_location}`],
                      ].map(([k, v]) => (
                        <div key={k}>
                          <div style={{ fontSize: "0.7rem", color: T.muted, marginBottom: "0.2rem" }}>{k}</div>
                          <div style={{ fontWeight: 700, color: T.navy }}>{v}</div>
                        </div>
                      ))}
                    </div>

                    {/* Passengers */}
                    <div style={{ marginTop: "1rem", paddingTop: "1rem", borderTop: `1px solid ${T.border}` }}>
                      <div style={{ fontSize: "0.7rem", fontWeight: 700, color: T.muted, textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: "0.5rem" }}>
                        Passengers ({passengers.length})
                      </div>
                      <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                        {passengers.map((p, i) => (
                          <div key={i} style={{ background: "#fff", border: `1px solid ${T.border}`, borderRadius: 10, padding: "0.75rem 1rem", fontSize: "0.8rem" }}>
                            <div style={{ fontWeight: 700, color: T.navy }}>{p.full_name} ({p.gender}, Age {p.age})</div>
                            <div style={{ fontSize: "0.72rem", color: T.muted, marginTop: "0.15rem" }}>
                              📞 {p.phone} &nbsp;|&nbsp; Emergency: {p.emergency_contact_name} ({p.emergency_contact_number})
                            </div>
                            {p.dietary_preference && p.dietary_preference !== "None" && (
                              <span style={{ marginTop: "0.3rem", display: "inline-block", fontSize: "0.68rem", background: T.goldLt, color: T.gold, padding: "0.1rem 0.5rem", borderRadius: 20 }}>
                                Diet: {p.dietary_preference}
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Pricing */}
                    <div style={{ marginTop: "1rem", paddingTop: "1rem", borderTop: `1px solid ${T.border}`, fontSize: "0.83rem", display: "flex", flexDirection: "column", gap: "0.4rem" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", color: T.muted }}>
                        <span>Passengers ({passengers.length})</span>
                        <span>₹{(calculateBookingTotal() - (trip.taxes || 0) + (trip.discount || 0)).toLocaleString("en-IN")}</span>
                      </div>
                      {trip.taxes > 0 && (
                        <div style={{ display: "flex", justifyContent: "space-between", color: T.muted }}>
                          <span>Taxes & Fees</span><span>+₹{trip.taxes.toLocaleString("en-IN")}</span>
                        </div>
                      )}
                      {trip.discount > 0 && (
                        <div style={{ display: "flex", justifyContent: "space-between", color: T.green }}>
                          <span>Discount</span><span>-₹{trip.discount.toLocaleString("en-IN")}</span>
                        </div>
                      )}
                      <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 900, fontSize: "1rem", color: T.navy, paddingTop: "0.6rem", borderTop: `1px solid ${T.border}`, marginTop: "0.4rem" }}>
                        <span>Total Payable</span>
                        <span style={{ color: T.green }}>₹{calculateBookingTotal().toLocaleString("en-IN")}</span>
                      </div>
                    </div>
                  </div>

                  {/* Mock payment notice */}
                  <div style={{ background: "#eff6ff", border: "1px solid #bfdbfe", borderRadius: 12, padding: "0.85rem 1.1rem", display: "flex", gap: "0.75rem", fontSize: "0.8rem", color: "#1d4ed8" }}>
                    <Shield size={15} style={{ flexShrink: 0, marginTop: 2 }} />
                    <span><strong>Demo Mode:</strong> Payment is skipped. Booking will be instantly confirmed upon submission.</span>
                  </div>

                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <button type="button" onClick={() => setBookingStep(1)}
                      style={{ padding: "0.65rem 1.25rem", background: "#fff", border: `1px solid ${T.border}`, borderRadius: 10, fontWeight: 600, fontSize: "0.82rem", cursor: "pointer", color: T.muted }}>
                      ← Back
                    </button>
                    <button type="button" onClick={handleConfirmReservation}
                      style={{ padding: "0.65rem 1.75rem", background: T.green, border: "none", borderRadius: 10, fontWeight: 800, fontSize: "0.88rem", cursor: "pointer", color: "#fff", boxShadow: "0 4px 16px rgba(22,163,74,0.25)" }}>
                      Confirm Booking ✓
                    </button>
                  </div>
                </div>
              )}

              {/* ── STEP 3: SUCCESS ── */}
              {bookingStep === 3 && confirmedBooking && (
                <div style={{ textAlign: "center", padding: "1rem 0" }}>
                  <div style={{
                    width: 64, height: 64, borderRadius: "50%", background: T.greenLt,
                    display: "flex", alignItems: "center", justifyContent: "center",
                    margin: "0 auto 1.25rem",
                    boxShadow: "0 4px 18px rgba(22,163,74,0.2)",
                  }}>
                    <Check size={32} style={{ color: T.green }} strokeWidth={3} />
                  </div>
                  <h3 style={{ margin: "0 0 0.5rem", fontSize: "1.5rem", fontWeight: 900, color: T.navy }}>Booking Confirmed!</h3>
                  <p style={{ fontSize: "0.88rem", color: T.muted, marginBottom: "1.5rem" }}>
                    Your seat has been reserved. Here are your booking details.
                  </p>

                  {/* Receipt */}
                  <div style={{ background: "#f8fafc", border: `1px solid ${T.border}`, borderRadius: 16, padding: "1.5rem", textAlign: "left", maxWidth: 420, margin: "0 auto 1.5rem", fontSize: "0.83rem" }}>
                    {[
                      ["Booking ID", confirmedBooking.booking_id],
                      ["Trip", trip.title],
                      ["Departure", trip.start_date],
                      ["Passengers", `${confirmedBooking.passenger_count} Person(s)`],
                      ["Amount Paid", `₹${confirmedBooking.total_amount?.toLocaleString("en-IN")}`],
                      ["Reporting at", trip.start_location],
                      ["Reporting Time", trip.reporting_time],
                    ].map(([k, v]) => (
                      <div key={k} style={{ display: "flex", justifyContent: "space-between", padding: "0.5rem 0", borderBottom: `1px solid ${T.border}` }}>
                        <span style={{ color: T.muted }}>{k}</span>
                        <span style={{ fontWeight: 700, color: T.navy, textAlign: "right" }}>{v}</span>
                      </div>
                    ))}
                    <div style={{ display: "flex", justifyContent: "space-between", paddingTop: "0.75rem" }}>
                      <span style={{ color: T.muted }}>Status</span>
                      <span style={{ background: T.greenLt, color: T.green, padding: "0.2rem 0.75rem", borderRadius: 20, fontSize: "0.72rem", fontWeight: 800 }}>✓ Confirmed</span>
                    </div>
                  </div>

                  <div style={{ display: "flex", justifyContent: "center", gap: "0.85rem" }}>
                    <Link to="/trips">
                      <button style={{ padding: "0.65rem 1.25rem", background: "#fff", border: `1px solid ${T.border}`, borderRadius: 10, fontWeight: 600, fontSize: "0.82rem", cursor: "pointer", color: T.muted }}>
                        Browse Trips
                      </button>
                    </Link>
                    <button onClick={() => { setIsBookingOpen(false); setBookingStep(1); setPassengers([]); fetchTripDetails(); }}
                      style={{ padding: "0.65rem 1.5rem", background: T.green, border: "none", borderRadius: 10, fontWeight: 800, fontSize: "0.85rem", cursor: "pointer", color: "#fff" }}>
                      View Trip Again
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Scoped responsive styles */}
      <style>{`
        @media (max-width: 900px) {
          .trip-hero-grid { grid-template-columns: 1fr !important; }
          .trip-body-grid { grid-template-columns: 1fr !important; }
          .trip-meta-grid { grid-template-columns: 1fr 1fr !important; }
        }
        @media (max-width: 600px) {
          .trip-meta-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  );
}
