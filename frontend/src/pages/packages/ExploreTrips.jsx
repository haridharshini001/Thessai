import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { BACKEND_URL } from "../../lib/api";
import { useAuth } from "../../contexts/AuthContext";
import {
  Compass,
  MapPin,
  Calendar,
  Clock,
  Users,
  Briefcase,
  Search,
  ShieldCheck,
  ArrowRight,
  SlidersHorizontal,
  Sparkles,
  CheckCircle2,
  XCircle,
  Timer,
  ChevronDown,
  Heart,
  Plane,
  Mountain,
  Waves,
  TreePine,
  Landmark,
  Baby,
  Tent,
  Route,
  Building2
} from "lucide-react";
import { toast, Toaster } from "sonner";

const GREEN = "#0F766E";
const BLUE = "#2563EB";
const SAND = "#FDF8F3";
const TEXT = "#1F2937";
const MUTED = "#6B7280";

function StatusBadge({ seats, status }) {
  if (status === "fully_booked") {
    return (
      <span className="status-badge booked">
        <XCircle size={12} />
        Fully Booked
      </span>
    );
  }

  if (seats <= 5) {
    return (
      <span className="status-badge fast">
        <Timer size={12} />
        Filling Fast
      </span>
    );
  }

  return (
    <span className="status-badge available">
      <CheckCircle2 size={12} />
      Available
    </span>
  );
}

const tripCategories = [
  { name: "All", icon: Compass },
  { name: "Adventure", icon: Mountain },
  { name: "Beach", icon: Waves },
  { name: "Mountains", icon: Mountain },
  { name: "Wildlife", icon: TreePine },
  { name: "Historical", icon: Landmark },
  { name: "Religious", icon: Landmark },
  { name: "Family", icon: Baby },
  { name: "Honeymoon", icon: Heart },
  { name: "Road Trip", icon: Route },
  { name: "Camping", icon: Tent },
  { name: "Weekend", icon: Plane },
  { name: "Corporate", icon: Building2 }
];

export default function ExploreTrips() {
  const { currentUser } = useAuth();

  const [activeTab, setActiveTab] = useState("explore");

  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [tripType, setTripType] = useState("All");
  const [duration, setDuration] = useState("");
  const [availability, setAvailability] = useState("");
  const [maxPrice, setMaxPrice] = useState("");

  const [bookings, setBookings] = useState([]);
  const [loadingBookings, setLoadingBookings] = useState(false);
  const [bookingFilter, setBookingFilter] = useState("all");

  useEffect(() => {
    if (activeTab === "explore") {
      fetchTrips();
    } else {
      fetchMyBookings();
    }
  }, [activeTab, tripType, duration, availability]);

  const fetchTrips = async () => {
    setLoading(true);

    try {
      const params = [];

      if (search) {
        params.push(`destination=${encodeURIComponent(search)}`);
      }

      if (tripType && tripType !== "All") {
        params.push(`trip_type=${encodeURIComponent(tripType)}`);
      }

      if (duration) {
        params.push(`duration=${duration}`);
      }

      if (availability) {
        params.push(`availability=${availability}`);
      }

      if (maxPrice) {
        params.push(`max_price=${maxPrice}`);
      }

      const qs = params.length ? `?${params.join("&")}` : "";

      const res = await fetch(`${BACKEND_URL}/api/trips${qs}`);

      if (res.ok) {
        const d = await res.json();
        setTrips(d.trips || []);
      } else {
        toast.error("Failed to load tour packages");
      }
    } catch {
      toast.error("Could not connect to server");
    } finally {
      setLoading(false);
    }
  };

  const fetchMyBookings = async () => {
    if (!currentUser) return;

    setLoadingBookings(true);

    try {
      const res = await fetch(
        `${BACKEND_URL}/api/bookings/my?email=${encodeURIComponent(
          currentUser.email
        )}`
      );

      if (res.ok) {
        const d = await res.json();
        setBookings(d.bookings || []);
      } else {
        toast.error("Failed to fetch bookings");
      }
    } catch {
      // Silent
    } finally {
      setLoadingBookings(false);
    }
  };

  const filteredBookings = () => {
    const today = new Date();

    return bookings.filter((b) => {
      const tripDate = new Date(b.reporting_date || "2026-09-15");
      const isPast = tripDate < today;
      const status = (b.booking_status || "").toLowerCase();

      if (bookingFilter === "cancelled") {
        return status === "cancelled";
      }

      if (bookingFilter === "completed") {
        return isPast && status !== "cancelled";
      }

      if (bookingFilter === "upcoming") {
        return !isPast && status !== "cancelled";
      }

      return true;
    });
  };

  const resetFilters = () => {
    setSearch("");
    setTripType("All");
    setDuration("");
    setAvailability("");
    setMaxPrice("");
  };

  return (
    <div className="explore-page">
      <Toaster position="top-right" richColors />

      {/* ================================
          PREMIUM HERO
      ================================= */}

      <section className="premium-hero">
        <div className="hero-glow hero-glow-one" />
        <div className="hero-glow hero-glow-two" />

        <div className="hero-inner">
          <div className="hero-copy">
            <div className="eyebrow">
              <Sparkles size={14} />
              CURATED JOURNEYS • UNFORGETTABLE MEMORIES
            </div>

            <h1>
              Your next
              <span> great journey </span>
              starts here.
            </h1>

            <p>
              Discover handpicked travel experiences, compare packages,
              and find the perfect journey for your next adventure.
            </p>

            <div className="hero-stats">
              <div>
                <strong>{trips.length || "100"}+</strong>
                <span>Curated Trips</span>
              </div>

              <div className="stat-divider" />

              <div>
                <strong>50+</strong>
                <span>Destinations</span>
              </div>

              <div className="stat-divider" />

              <div>
                <strong>24/7</strong>
                <span>Travel Support</span>
              </div>
            </div>
          </div>

          <div className="hero-visual">
            <div className="hero-image-card">
              <img
                src="https://images.unsplash.com/photo-1524492412937-b28074a5d7da?q=80&w=1200"
                alt="Beautiful travel destination"
              />

              <div className="image-overlay" />

              <div className="floating-location">
                <div className="location-icon">
                  <MapPin size={17} />
                </div>

                <div>
                  <span>Featured Destination</span>
                  <strong>Explore India</strong>
                </div>
              </div>

              <div className="floating-rating">
                <span>★</span>
                <strong>4.9</strong>
                <small>Travel rating</small>
              </div>
            </div>

            <div className="decorative-circle circle-one" />
            <div className="decorative-circle circle-two" />
          </div>
        </div>
      </section>

      {/* ================================
          NAVIGATION / TABS
      ================================= */}

      <div className="content-wrapper">
        <div className="experience-tabs">
          <button
            className={activeTab === "explore" ? "active" : ""}
            onClick={() => setActiveTab("explore")}
          >
            <Compass size={17} />
            Explore Trips
          </button>

          {currentUser && (
            <button
              className={activeTab === "mybookings" ? "active" : ""}
              onClick={() => setActiveTab("mybookings")}
            >
              <Briefcase size={17} />
              My Trips
            </button>
          )}
        </div>

        {/* ================================
            EXPLORE
        ================================= */}

        {activeTab === "explore" && (
          <>
            {/* Search bar */}
            <section className="search-panel">
              <div className="search-main">
                <Search size={20} />

                <div>
                  <label>Where do you want to go?</label>

                  <input
                    type="text"
                    placeholder="Search destinations like Kashmir, Kerala..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") fetchTrips();
                    }}
                  />
                </div>
              </div>

              <div className="search-divider" />

              <div className="search-option">
                <Calendar size={18} />

                <div>
                  <label>Travel Duration</label>

                  <select
                    value={duration}
                    onChange={(e) => setDuration(e.target.value)}
                  >
                    <option value="">Any duration</option>
                    <option value="1-3">1–3 Days</option>
                    <option value="4-7">4–7 Days</option>
                    <option value="8-14">8–14 Days</option>
                    <option value="15+">15+ Days</option>
                  </select>
                </div>
              </div>

              <button className="search-button" onClick={fetchTrips}>
                Search Trips
                <ArrowRight size={17} />
              </button>
            </section>

            {/* Categories */}
            <section className="category-section">
              <div className="section-heading">
                <div>
                  <span className="section-kicker">FIND YOUR STYLE</span>
                  <h2>Explore by experience</h2>
                </div>

                <span className="category-count">
                  {tripCategories.length - 1} categories
                </span>
              </div>

              <div className="category-scroll">
                {tripCategories.map((category) => {
                  const Icon = category.icon;

                  return (
                    <button
                      key={category.name}
                      className={
                        tripType === category.name
                          ? "category-pill active"
                          : "category-pill"
                      }
                      onClick={() => setTripType(category.name)}
                    >
                      <Icon size={17} />
                      {category.name}
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Main content */}
            <div className="trip-layout">
              {/* Filter sidebar */}
              <aside className="filter-card">
                <div className="filter-header">
                  <div className="filter-title">
                    <div className="filter-icon">
                      <SlidersHorizontal size={17} />
                    </div>

                    <div>
                      <strong>Refine your search</strong>
                      <span>Find your perfect trip</span>
                    </div>
                  </div>

                  <button onClick={resetFilters}>Reset</button>
                </div>

                <div className="filter-group">
                  <label>Destination</label>

                  <div className="input-with-icon">
                    <MapPin size={15} />

                    <input
                      type="text"
                      placeholder="Any destination"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                    />
                  </div>
                </div>

                <div className="filter-group">
                  <label>Maximum Budget</label>

                  <div className="input-with-prefix">
                    <span>₹</span>

                    <input
                      type="number"
                      placeholder="Your budget"
                      value={maxPrice}
                      onChange={(e) => setMaxPrice(e.target.value)}
                    />
                  </div>
                </div>

                <div className="filter-group">
                  <label>Duration</label>

                  <div className="select-wrapper">
                    <select
                      value={duration}
                      onChange={(e) => setDuration(e.target.value)}
                    >
                      <option value="">Any duration</option>
                      <option value="1-3">1–3 Days</option>
                      <option value="4-7">4–7 Days</option>
                      <option value="8-14">8–14 Days</option>
                      <option value="15+">15+ Days</option>
                    </select>

                    <ChevronDown size={15} />
                  </div>
                </div>

                <div className="filter-group">
                  <label>Availability</label>

                  <div className="select-wrapper">
                    <select
                      value={availability}
                      onChange={(e) => setAvailability(e.target.value)}
                    >
                      <option value="">All availability</option>
                      <option value="available">
                        Available Seats
                      </option>
                      <option value="filling_fast">
                        Filling Fast
                      </option>
                      <option value="fully_booked">
                        Fully Booked
                      </option>
                    </select>

                    <ChevronDown size={15} />
                  </div>
                </div>

                <button
                  className="apply-filter"
                  onClick={fetchTrips}
                >
                  Apply Filters
                  <ArrowRight size={15} />
                </button>
              </aside>

              {/* Trips */}
              <main className="trips-content">
                <div className="trips-heading">
                  <div>
                    <span className="section-kicker">
                      CURATED FOR YOU
                    </span>

                    <h2>
                      Discover your next escape
                    </h2>
                  </div>

                  {!loading && (
                    <div className="results-count">
                      <strong>{trips.length}</strong> experiences found
                    </div>
                  )}
                </div>

                {loading ? (
                  <div className="loading-state">
                    <div className="premium-spinner" />
                    <h3>Finding beautiful places...</h3>
                    <p>
                      Searching our collection of curated journeys.
                    </p>
                  </div>
                ) : trips.length === 0 ? (
                  <div className="empty-state">
                    <div className="empty-icon">
                      <Compass size={34} />
                    </div>

                    <h3>No journeys found</h3>

                    <p>
                      We couldn't find trips matching your current
                      filters.
                    </p>

                    <button onClick={resetFilters}>
                      Clear all filters
                    </button>
                  </div>
                ) : (
                  <div className="trip-grid">
                    {trips.map((t) => {
                      const status = t.status || "published";
                      const isBookable = status !== "fully_booked";

                      return (
                        <article
                          key={t.id}
                          className="trip-card"
                        >
                          {/* Image */}
                          <div className="trip-image">
                            <img
                              src={
                                t.cover_image ||
                                "https://images.unsplash.com/photo-1566837430541-118fa0ef2b77?q=80&w=800"
                              }
                              alt={t.title}
                            />

                            <div className="trip-image-gradient" />

                            <div className="trip-status">
                              <StatusBadge
                                seats={t.available_seats}
                                status={status}
                              />
                            </div>

                            <div className="trip-type">
                              {t.trip_type}
                            </div>

                            <button className="favorite-button">
                              <Heart size={16} />
                            </button>

                            <div className="trip-destination">
                              <MapPin size={13} />
                              {t.start_location}
                            </div>
                          </div>

                          {/* Content */}
                          <div className="trip-card-body">
                            <div className="organizer">
                              <div className="organizer-avatar">
                                <ShieldCheck size={13} />
                              </div>

                              <span>
                                Verified Organizer
                              </span>
                            </div>

                            <h3>{t.title}</h3>

                            <p className="trip-description">
                              {t.short_description ||
                                "Experience a memorable journey with carefully planned activities and beautiful destinations."}
                            </p>

                            <div className="trip-meta">
                              <div>
                                <Clock size={14} />
                                <span>
                                  {t.days}D / {t.nights}N
                                </span>
                              </div>

                              <div>
                                <Calendar size={14} />
                                <span>
                                  {t.start_date || "Flexible"}
                                </span>
                              </div>

                              <div>
                                <Users size={14} />
                                <span>
                                  {t.available_seats} seats
                                </span>
                              </div>
                            </div>

                            <div className="trip-footer">
                              <div className="trip-price">
                                <span>Starting from</span>

                                <strong>
                                  ₹
                                  {(t.price_adult || 0).toLocaleString(
                                    "en-IN"
                                  )}
                                </strong>

                                <small> / person</small>
                              </div>

                              <Link
                                to={`/trips/${t.id}`}
                                className={
                                  isBookable
                                    ? "trip-button"
                                    : "trip-button disabled"
                                }
                              >
                                View Trip
                                <ArrowRight size={15} />
                              </Link>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </main>
            </div>
          </>
        )}

        {/* ================================
            MY BOOKINGS
        ================================= */}

        {activeTab === "mybookings" && (
          <section className="my-trips-section">
            <div className="my-trips-hero">
              <div>
                <span className="section-kicker">
                  YOUR JOURNEYS
                </span>

                <h1>Your travel collection</h1>

                <p>
                  Keep track of your upcoming adventures and past
                  journeys in one place.
                </p>
              </div>

              <div className="my-trip-illustration">
                <Plane size={42} />
              </div>
            </div>

            <div className="booking-tabs">
              {["all", "upcoming", "completed", "cancelled"].map(
                (filter) => (
                  <button
                    key={filter}
                    className={
                      bookingFilter === filter ? "active" : ""
                    }
                    onClick={() => setBookingFilter(filter)}
                  >
                    {filter === "all"
                      ? "All Trips"
                      : filter === "upcoming"
                      ? "Upcoming"
                      : filter === "completed"
                      ? "Completed"
                      : "Cancelled"}
                  </button>
                )
              )}
            </div>

            {loadingBookings ? (
              <div className="loading-state">
                <div className="premium-spinner" />

                <h3>Loading your journeys...</h3>

                <p>
                  Getting your latest booking information.
                </p>
              </div>
            ) : filteredBookings().length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">
                  <Briefcase size={34} />
                </div>

                <h3>No trips to show</h3>

                <p>
                  Your booked adventures will appear here.
                </p>

                <button
                  onClick={() => setActiveTab("explore")}
                >
                  Explore Trips
                  <ArrowRight size={15} />
                </button>
              </div>
            ) : (
              <div className="booking-grid">
                {filteredBookings().map((b) => (
                  <article
                    key={b.id}
                    className="booking-card"
                  >
                    <div className="booking-top">
                      <span className="booking-id">
                        {b.booking_id}
                      </span>

                      <span
                        className={`booking-status ${
                          b.booking_status === "confirmed"
                            ? "confirmed"
                            : b.booking_status === "cancelled"
                            ? "cancelled"
                            : "pending"
                        }`}
                      >
                        {b.booking_status === "confirmed"
                          ? "✓ Confirmed"
                          : b.booking_status === "cancelled"
                          ? "✕ Cancelled"
                          : "⏳ Pending"}
                      </span>
                    </div>

                    <h3>{b.trip_title}</h3>

                    <div className="booking-details">
                      <div>
                        <Calendar size={15} />

                        <span>
                          <small>Reporting Date</small>
                          <strong>
                            {b.reporting_date || "—"}
                          </strong>
                        </span>
                      </div>

                      <div>
                        <Clock size={15} />

                        <span>
                          <small>Time & Location</small>
                          <strong>
                            {b.reporting_time || "—"} ·{" "}
                            {b.reporting_location || "—"}
                          </strong>
                        </span>
                      </div>

                      <div>
                        <Users size={15} />

                        <span>
                          <small>Passengers</small>
                          <strong>
                            {b.passenger_count ||
                              b.passengers?.length ||
                              1}{" "}
                            person(s)
                          </strong>
                        </span>
                      </div>
                    </div>

                    <div className="booking-footer">
                      <div>
                        <span>Total Paid</span>

                        <strong>
                          ₹
                          {(
                            b.total_amount || 0
                          ).toLocaleString("en-IN")}
                        </strong>
                      </div>

                      <Link
                        to={`/trips/${b.trip_id}`}
                        className="booking-view"
                      >
                        View Trip
                        <ArrowRight size={14} />
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}
      </div>

        {/* ================================
          PREMIUM STYLES
      ================================= */}

      <style>{`
        * {
          box-sizing: border-box;
        }

        .explore-page {
          min-height: 100vh;
          background: ${SAND};
          color: ${TEXT};
          font-family: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
          padding-top: 72px;
        }

        button,
        input,
        select {
          font-family: inherit;
        }

        /* HERO */

        .premium-hero {
          position: relative;
          overflow: hidden;
          background:
            radial-gradient(circle at 85% 20%, rgba(37, 99, 235, 0.12), transparent 30%),
            radial-gradient(circle at 10% 80%, rgba(20, 184, 166, 0.10), transparent 30%),
            linear-gradient(135deg, #f8fbff 0%, #fdf8f3 55%, #eef9f7 100%);
          border-bottom: 1px solid rgba(15, 118, 110, 0.08);
        }

        .hero-inner {
          max-width: 1250px;
          margin: 0 auto;
          padding: 72px 28px 78px;
          display: grid;
          grid-template-columns: 1fr 0.9fr;
          gap: 70px;
          align-items: center;
        }

        .hero-copy {
          position: relative;
          z-index: 2;
        }

        .eyebrow,
        .section-kicker {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          color: ${GREEN};
          font-size: 11px;
          font-weight: 800;
          letter-spacing: 0.12em;
        }

        .hero-copy h1 {
          margin: 18px 0;
          max-width: 680px;
          font-size: clamp(42px, 5vw, 68px);
          line-height: 1.02;
          letter-spacing: -0.055em;
          font-weight: 850;
          color: #172033;
        }

        .hero-copy h1 span {
          background: linear-gradient(90deg, ${GREEN}, ${BLUE});
          -webkit-background-clip: text;
          background-clip: text;
          color: transparent;
        }

        .hero-copy > p {
          max-width: 590px;
          margin: 0;
          color: #667085;
          font-size: 17px;
          line-height: 1.75;
        }

        .hero-stats {
          margin-top: 38px;
          display: flex;
          align-items: center;
          gap: 22px;
        }

        .hero-stats div:not(.stat-divider) {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .hero-stats strong {
          font-size: 22px;
          color: #172033;
        }

        .hero-stats span {
          font-size: 11px;
          color: #8A93A3;
          font-weight: 600;
        }

        .stat-divider {
          height: 32px;
          width: 1px;
          background: #D8DEE8;
        }

        .hero-visual {
          position: relative;
          min-height: 470px;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .hero-image-card {
          position: relative;
          width: min(100%, 460px);
          height: 490px;
          border-radius: 34px;
          overflow: hidden;
          transform: rotate(2deg);
          box-shadow:
            0 35px 80px rgba(31, 41, 55, 0.16),
            0 8px 24px rgba(31, 41, 55, 0.08);
          border: 8px solid rgba(255,255,255,0.8);
        }

        .hero-image-card img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .image-overlay {
          position: absolute;
          inset: 0;
          background: linear-gradient(
            to bottom,
            rgba(0,0,0,0.02),
            rgba(0,0,0,0.03) 45%,
            rgba(0,0,0,0.58)
          );
        }

        .floating-location {
          position: absolute;
          bottom: 28px;
          left: 24px;
          right: 24px;
          padding: 14px;
          border-radius: 18px;
          display: flex;
          align-items: center;
          gap: 12px;
          background: rgba(255,255,255,0.91);
          backdrop-filter: blur(15px);
        }

        .location-icon {
          width: 38px;
          height: 38px;
          border-radius: 12px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          background: ${GREEN};
        }

        .floating-location div:last-child {
          display: flex;
          flex-direction: column;
          gap: 2px;
        }

        .floating-location span {
          font-size: 10px;
          color: #8991A0;
          font-weight: 600;
        }

        .floating-location strong {
          font-size: 14px;
          color: #1F2937;
        }

        .floating-rating {
          position: absolute;
          top: 28px;
          right: 24px;
          display: flex;
          align-items: center;
          gap: 5px;
          padding: 9px 12px;
          border-radius: 30px;
          background: rgba(255,255,255,0.93);
          backdrop-filter: blur(12px);
        }

        .floating-rating span {
          color: #F59E0B;
        }

        .floating-rating strong {
          font-size: 13px;
        }

        .floating-rating small {
          color: #8991A0;
          font-size: 9px;
        }

        .decorative-circle {
          position: absolute;
          border-radius: 50%;
          border: 1px solid rgba(15,118,110,0.13);
        }

        .circle-one {
          width: 110px;
          height: 110px;
          left: 0;
          top: 40px;
        }

        .circle-two {
          width: 170px;
          height: 170px;
          right: -20px;
          bottom: 15px;
        }

        /* CONTENT */

        .content-wrapper {
          max-width: 1250px;
          margin: 0 auto;
          padding: 0 28px 80px;
        }

        .experience-tabs {
          margin-top: -28px;
          position: relative;
          z-index: 5;
          width: fit-content;
          padding: 6px;
          display: flex;
          gap: 5px;
          border-radius: 15px;
          background: rgba(255,255,255,0.92);
          box-shadow: 0 12px 35px rgba(31,41,55,0.08);
          border: 1px solid rgba(255,255,255,0.9);
        }

        .experience-tabs button {
          border: none;
          background: transparent;
          color: #778091;
          padding: 11px 19px;
          border-radius: 10px;
          font-size: 13px;
          font-weight: 750;
          cursor: pointer;
          display: flex;
          align-items: center;
          gap: 7px;
          transition: all .2s ease;
        }

        .experience-tabs button.active {
          color: white;
          background: linear-gradient(135deg, ${GREEN}, #0D9488);
          box-shadow: 0 5px 15px rgba(15,118,110,0.22);
        }

        /* SEARCH */

        .search-panel {
          margin-top: 35px;
          padding: 10px;
          display: grid;
          grid-template-columns: 1.5fr 1px 1fr auto;
          align-items: center;
          gap: 20px;
          background: rgba(255,255,255,0.95);
          border: 1px solid #ECEFF3;
          border-radius: 21px;
          box-shadow: 0 16px 45px rgba(31,41,55,0.07);
        }

        .search-main,
        .search-option {
          display: flex;
          align-items: center;
          gap: 13px;
          padding: 8px 15px;
        }

        .search-main > svg,
        .search-option > svg {
          color: ${GREEN};
          flex-shrink: 0;
        }

        .search-main div,
        .search-option div {
          min-width: 0;
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .search-panel label {
          color: #8A93A3;
          font-size: 10px;
          font-weight: 750;
          text-transform: uppercase;
          letter-spacing: .06em;
        }

        .search-panel input,
        .search-panel select {
          width: 100%;
          border: none;
          outline: none;
          background: transparent;
          color: #273142;
          font-size: 13px;
          font-weight: 650;
        }

        .search-panel input::placeholder {
          color: #A4ABB6;
        }

        .search-panel select {
          cursor: pointer;
        }

        .search-divider {
          width: 1px;
          height: 38px;
          background: #E9ECF1;
        }

        .search-button {
          height: 52px;
          padding: 0 22px;
          border: none;
          border-radius: 14px;
          display: flex;
          align-items: center;
          gap: 8px;
          color: white;
          background: linear-gradient(135deg, ${GREEN}, #0D9488);
          font-size: 13px;
          font-weight: 800;
          cursor: pointer;
          box-shadow: 0 7px 18px rgba(15,118,110,0.2);
          transition: all .2s ease;
        }

        .search-button:hover {
          transform: translateY(-1px);
          box-shadow: 0 10px 22px rgba(15,118,110,0.26);
        }
        /* CONTENT */

        .content-wrapper {
          max-width: 1250px;
          margin: 0 auto;
          padding: 0 28px 80px;
        }

        .experience-tabs {
          margin-top: -28px;
          position: relative;
          z-index: 5;
          width: fit-content;
          padding: 6px;
          display: flex;
          gap: 5px;
          border-radius: 15px;
          background: rgba(255,255,255,0.92);
          box-shadow: 0 12px 35px rgba(31,41,55,0.08);
          border: 1px solid rgba(255,255,255,0.9);
        }

        .experience-tabs button {
          border: none;
          background: transparent;
          color: #778091;
          padding: 11px 19px;
          border-radius: 10px;
          font-size: 13px;
          font-weight: 750;
          cursor: pointer;
          display: flex;
          align-items: center;
          gap: 7px;
          transition: all .2s ease;
        }

        .experience-tabs button.active {
          color: white;
          background: linear-gradient(135deg, ${GREEN}, #0D9488);
          box-shadow: 0 5px 15px rgba(15,118,110,0.22);
        }

        /* SEARCH */

        .search-panel {
          margin-top: 35px;
          padding: 10px;
          display: grid;
          grid-template-columns: 1.5fr 1px 1fr auto;
          align-items: center;
          gap: 20px;
          background: rgba(255,255,255,0.95);
          border: 1px solid #ECEFF3;
          border-radius: 21px;
          box-shadow: 0 16px 45px rgba(31,41,55,0.07);
        }

        .search-main,
        .search-option {
          display: flex;
          align-items: center;
          gap: 13px;
          padding: 8px 15px;
        }

        .search-main > svg,
        .search-option > svg {
          color: ${GREEN};
          flex-shrink: 0;
        }

        .search-main div,
        .search-option div {
          min-width: 0;
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .search-panel label {
          color: #8A93A3;
          font-size: 10px;
          font-weight: 750;
          text-transform: uppercase;
          letter-spacing: .06em;
        }

        .search-panel input,
        .search-panel select {
          width: 100%;
          border: none;
          outline: none;
          background: transparent;
          color: #273142;
          font-size: 13px;
          font-weight: 650;
        }

        .search-panel input::placeholder {
          color: #A4ABB6;
        }

        .search-panel select {
          cursor: pointer;
        }

        .search-divider {
          width: 1px;
          height: 38px;
          background: #E9ECF1;
        }

        .search-button {
          height: 52px;
          padding: 0 22px;
          border: none;
          border-radius: 14px;
          display: flex;
          align-items: center;
          gap: 8px;
          color: white;
          background: linear-gradient(135deg, ${GREEN}, #0D9488);
          font-size: 13px;
          font-weight: 800;
          cursor: pointer;
          box-shadow: 0 7px 18px rgba(15,118,110,0.2);
          transition: all .2s ease;
        }

        .search-button:hover {
          transform: translateY(-1px);
          box-shadow: 0 10px 22px rgba(15,118,110,0.26);
        }

        /* CATEGORIES */

        .category-section {
          margin-top: 52px;
        }

        .section-heading,
        .trips-heading {
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          gap: 20px;
        }

        .section-heading h2,
        .trips-heading h2 {
          margin: 6px 0 0;
          font-size: 25px;
          letter-spacing: -0.035em;
          color: #172033;
        }

        .category-count,
        .results-count {
          color: #8991A0;
          font-size: 12px;
          font-weight: 600;
        }

        .category-scroll {
          margin-top: 20px;
          display: flex;
          gap: 9px;
          overflow-x: auto;
          padding-bottom: 5px;
          scrollbar-width: none;
        }

        .category-scroll::-webkit-scrollbar {
          display: none;
        }

        .category-pill {
          flex-shrink: 0;
          display: flex;
          align-items: center;
          gap: 7px;
          padding: 10px 14px;
          border: 1px solid #E5E8ED;
          background: rgba(255,255,255,0.72);
          color: #667085;
          border-radius: 30px;
          font-size: 12px;
          font-weight: 700;
          cursor: pointer;
          transition: all .2s ease;
        }

        .category-pill:hover {
          border-color: #A8DAD5;
          color: ${GREEN};
          background: white;
        }

        .category-pill.active {
          color: white;
          background: ${GREEN};
          border-color: ${GREEN};
          box-shadow: 0 6px 15px rgba(15,118,110,0.17);
        }  
        /* MAIN GRID */

        .trip-layout {
          margin-top: 45px;
          display: grid;
          grid-template-columns: 245px minmax(0, 1fr);
          gap: 30px;
          align-items: start;
        }

        .filter-card {
          position: sticky;
          top: 92px;
          padding: 20px;
          background: rgba(255,255,255,0.9);
          border: 1px solid #E9ECEF;
          border-radius: 20px;
          box-shadow: 0 10px 30px rgba(31,41,55,0.045);
        }

        .filter-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding-bottom: 17px;
          border-bottom: 1px solid #EFF1F4;
          margin-bottom: 20px;
        }

        .filter-title {
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .filter-title div:last-child {
          display: flex;
          flex-direction: column;
          gap: 2px;
        }

        .filter-title strong {
          font-size: 12px;
          color: #263142;
        }

        .filter-title span {
          font-size: 9px;
          color: #9AA2AF;
        }

        .filter-icon {
          width: 34px;
          height: 34px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 10px;
          color: ${GREEN};
          background: #E8F6F4;
        }

        .filter-header button {
          border: none;
          background: transparent;
          color: ${BLUE};
          font-size: 10px;
          font-weight: 700;
          cursor: pointer;
        }

        .filter-group {
          margin-bottom: 18px;
        }

        .filter-group > label {
          display: block;
          margin-bottom: 7px;
          color: #596273;
          font-size: 10px;
          font-weight: 750;
          text-transform: uppercase;
          letter-spacing: .05em;
        }

        .input-with-icon,
        .input-with-prefix,
        .select-wrapper {
          height: 40px;
          display: flex;
          align-items: center;
          border: 1px solid #E4E7EC;
          border-radius: 10px;
          background: #FCFDFD;
          transition: border .2s ease;
        }

        .input-with-icon:focus-within,
        .input-with-prefix:focus-within,
        .select-wrapper:focus-within {
          border-color: #9DD7D1;
        }

        .input-with-icon {
          padding: 0 11px;
          gap: 7px;
        }

        .input-with-icon svg {
          color: #98A0AE;
          flex-shrink: 0;
        }

        .input-with-icon input,
        .input-with-prefix input {
          width: 100%;
          border: none;
          outline: none;
          background: transparent;
          color: #273142;
          font-size: 11px;
        }

        .input-with-prefix {
          padding: 0 10px;
          gap: 5px;
        }

        .input-with-prefix span {
          color: ${GREEN};
          font-weight: 800;
          font-size: 12px;
        }

        .select-wrapper {
          position: relative;
          padding: 0 10px;
        }

        .select-wrapper select {
          appearance: none;
          width: 100%;
          border: none;
          outline: none;
          background: transparent;
          color: #4B5563;
          font-size: 11px;
          cursor: pointer;
        }

        .select-wrapper svg {
          position: absolute;
          right: 9px;
          color: #9AA2AF;
          pointer-events: none;
        }

        .apply-filter {
          width: 100%;
          height: 41px;
          display: flex;
          justify-content: center;
          align-items: center;
          gap: 7px;
          border: none;
          border-radius: 10px;
          color: white;
          background: ${GREEN};
          font-size: 11px;
          font-weight: 800;
          cursor: pointer;
          transition: all .2s ease;
        }

        .apply-filter:hover {
          background: #0D625C;
          transform: translateY(-1px);
        }

        /* TRIPS */

        .trips-heading {
          margin-bottom: 20px;
        }

        .trip-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 20px;
        }

        .trip-card {
          overflow: hidden;
          background: white;
          border: 1px solid #E8EBEF;
          border-radius: 20px;
          box-shadow: 0 7px 25px rgba(31,41,55,0.045);
          transition: transform .25s ease, box-shadow .25s ease;
        }

        .trip-card:hover {
          transform: translateY(-5px);
          box-shadow: 0 18px 40px rgba(31,41,55,0.11);
        }

        .trip-image {
          height: 220px;
          position: relative;
          overflow: hidden;
          background: #EEF1F3;
        }

        .trip-image img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          transition: transform .5s ease;
        }

        .trip-card:hover .trip-image img {
          transform: scale(1.06);
        }

        .trip-image-gradient {
          position: absolute;
          inset: 0;
          background: linear-gradient(
            to bottom,
            rgba(0,0,0,0.05),
            transparent 48%,
            rgba(0,0,0,0.42)
          );
        }

        .trip-status {
          position: absolute;
          top: 13px;
          left: 13px;
        }

        .status-badge {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          padding: 6px 9px;
          border-radius: 30px;
          font-size: 9px;
          font-weight: 800;
          backdrop-filter: blur(8px);
        }

        .status-badge.available {
          color: #166534;
          background: rgba(220,252,231,0.94);
          border: 1px solid #BBF7D0;
        }

        .status-badge.fast {
          color: #9A3412;
          background: rgba(255,247,237,0.95);
          border: 1px solid #FED7AA;
        }

        .status-badge.booked {
          color: #991B1B;
          background: rgba(254,226,226,0.95);
          border: 1px solid #FECACA;
        }

        .trip-type {
          position: absolute;
          bottom: 13px;
          left: 13px;
          padding: 5px 9px;
          border-radius: 20px;
          background: rgba(255,255,255,0.92);
          color: #374151;
          font-size: 9px;
          font-weight: 800;
          text-transform: uppercase;
          letter-spacing: .05em;
        }

        .favorite-button {
          position: absolute;
          right: 13px;
          top: 13px;
          width: 33px;
          height: 33px;
          display: flex;
          align-items: center;
          justify-content: center;
          border: none;
          border-radius: 50%;
          color: white;
          background: rgba(0,0,0,0.28);
          backdrop-filter: blur(8px);
          cursor: pointer;
          transition: all .2s ease;
        }

        .favorite-button:hover {
          background: white;
          color: #EF4444;
        }

        .trip-destination {
          position: absolute;
          bottom: 13px;
          right: 13px;
          color: white;
          font-size: 9px;
          font-weight: 700;
          display: flex;
          align-items: center;
          gap: 4px;
          max-width: 48%;
          overflow: hidden;
          white-space: nowrap;
          text-overflow: ellipsis;
        }

        .trip-card-body {
          padding: 17px;
        }

        .organizer {
          display: flex;
          align-items: center;
          gap: 6px;
          color: #8991A0;
          font-size: 9px;
          font-weight: 650;
        }

        .organizer-avatar {
          width: 22px;
          height: 22px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: ${GREEN};
          background: #E8F6F4;
          border-radius: 7px;
        }

        .trip-card h3 {
          margin: 10px 0 6px;
          color: #1C2635;
          font-size: 17px;
          line-height: 1.3;
          letter-spacing: -.02em;
        }

        .trip-description {
          margin: 0;
          min-height: 36px;
          color: #7A8392;
          font-size: 11px;
          line-height: 1.6;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }

        .trip-meta {
          margin-top: 15px;
          padding: 12px 0;
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 5px;
          border-top: 1px solid #F0F2F4;
          border-bottom: 1px solid #F0F2F4;
        }

        .trip-meta div {
          display: flex;
          align-items: center;
          gap: 5px;
          min-width: 0;
          color: #6B7280;
          font-size: 9px;
        }

        .trip-meta svg {
          color: ${GREEN};
          flex-shrink: 0;
        }

        .trip-meta span {
          overflow: hidden;
          white-space: nowrap;
          text-overflow: ellipsis;
        }

        .trip-footer {
          margin-top: 14px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
        }

        .trip-price {
          display: flex;
          flex-direction: column;
        }

        .trip-price span {
          color: #A0A7B3;
          font-size: 8px;
          text-transform: uppercase;
          letter-spacing: .05em;
          font-weight: 700;
        }

        .trip-price strong {
          color: #182232;
          font-size: 19px;
          letter-spacing: -.03em;
        }

        .trip-price small {
          display: none;
        }

        .trip-button {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 9px 13px;
          border-radius: 9px;
          text-decoration: none;
          color: white;
          background: ${GREEN};
          font-size: 10px;
          font-weight: 800;
          transition: all .2s ease;
        }

        .trip-button:hover {
          background: #0D625C;
          transform: translateX(1px);
        }

        .trip-button.disabled {
          background: #E5E7EB;
          color: #9CA3AF;
          pointer-events: none;
        }
        /* LOADING / EMPTY */

        .loading-state,
        .empty-state {
          min-height: 360px;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          text-align: center;
          background: rgba(255,255,255,0.7);
          border: 1px solid #E8EBEF;
          border-radius: 22px;
        }

        .premium-spinner {
          width: 40px;
          height: 40px;
          border-radius: 50%;
          border: 3px solid #DCEEEB;
          border-top-color: ${GREEN};
          animation: spin .8s linear infinite;
        }

        @keyframes spin {
          to {
            transform: rotate(360deg);
          }
        }

        .loading-state h3,
        .empty-state h3 {
          margin: 15px 0 5px;
          color: #293344;
          font-size: 15px;
        }

        .loading-state p,
        .empty-state p {
          margin: 0;
          color: #9098A6;
          font-size: 11px;
        }

        .empty-icon {
          width: 65px;
          height: 65px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: ${GREEN};
          background: #E8F6F4;
          border-radius: 20px;
        }

        .empty-state button {
          margin-top: 18px;
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 9px 14px;
          border: none;
          border-radius: 9px;
          color: white;
          background: ${GREEN};
          font-size: 11px;
          font-weight: 750;
          cursor: pointer;
        }

        /* MY TRIPS */

        .my-trips-section {
          padding-top: 38px;
        }

        .my-trips-hero {
          position: relative;
          overflow: hidden;
          min-height: 210px;
          padding: 40px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          border-radius: 27px;
          background:
            radial-gradient(circle at 90% 20%, rgba(37,99,235,.10), transparent 30%),
            linear-gradient(135deg, #EFF9F7, #F5F8FF 60%, #FFF9F3);
          border: 1px solid #E5ECEB;
        }

        .my-trips-hero h1 {
          margin: 8px 0;
          color: #1B2637;
          font-size: 34px;
          letter-spacing: -.045em;
        }

        .my-trips-hero p {
          margin: 0;
          max-width: 530px;
          color: #747E8D;
          font-size: 13px;
          line-height: 1.7;
        }

        .my-trip-illustration {
          width: 105px;
          height: 105px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 32px;
          color: ${GREEN};
          background: rgba(255,255,255,.8);
          box-shadow: 0 15px 35px rgba(31,41,55,.06);
          transform: rotate(7deg);
        }

        .booking-tabs {
          margin: 30px 0 20px;
          display: flex;
          gap: 7px;
          flex-wrap: wrap;
        }

        .booking-tabs button {
          padding: 9px 15px;
          border: 1px solid #E3E7EC;
          border-radius: 30px;
          background: white;
          color: #778091;
          font-size: 10px;
          font-weight: 750;
          cursor: pointer;
        }

        .booking-tabs button.active {
          color: white;
          background: ${GREEN};
          border-color: ${GREEN};
        }

        .booking-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0,1fr));
          gap: 18px;
        }

        .booking-card {
          padding: 20px;
          background: white;
          border: 1px solid #E8EBEF;
          border-radius: 19px;
          box-shadow: 0 7px 25px rgba(31,41,55,.04);
        }

        .booking-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
        }

        .booking-id {
          color: #A1A8B3;
          font-family: monospace;
          font-size: 9px;
        }

        .booking-status {
          padding: 5px 9px;
          border-radius: 20px;
          font-size: 9px;
          font-weight: 800;
        }

        .booking-status.confirmed {
          color: #166534;
          background: #DCFCE7;
        }

        .booking-status.cancelled {
          color: #991B1B;
          background: #FEE2E2;
        }

        .booking-status.pending {
          color: #854D0E;
          background: #FEF9C3;
        }

        .booking-card h3 {
          margin: 16px 0;
          color: #1D2838;
          font-size: 17px;
        }

        .booking-details {
          padding: 14px;
          display: flex;
          flex-direction: column;
          gap: 12px;
          background: #FAFBFC;
          border: 1px solid #F0F2F4;
          border-radius: 12px;
        }

        .booking-details > div {
          display: flex;
          gap: 9px;
        }

        .booking-details svg {
          margin-top: 2px;
          color: ${GREEN};
          flex-shrink: 0;
        }

        .booking-details span {
          display: flex;
          flex-direction: column;
          gap: 2px;
          min-width: 0;
        }

        .booking-details small {
          color: #9AA2AE;
          font-size: 8px;
        }

        .booking-details strong {
          color: #364152;
          font-size: 10px;
        }

        .booking-footer {
          margin-top: 16px;
          padding-top: 14px;
          border-top: 1px solid #EFF1F4;
          display: flex;
          align-items: center;
          justify-content: space-between;
        }

        .booking-footer div {
          display: flex;
          flex-direction: column;
          gap: 2px;
        }

        .booking-footer span {
          color: #A0A7B3;
          font-size: 8px;
          text-transform: uppercase;
          font-weight: 700;
        }

        .booking-footer strong {
          color: #172033;
          font-size: 18px;
        }

        .booking-view {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 8px 12px;
          border: 1px solid #A8D7D2;
          border-radius: 9px;
          color: ${GREEN};
          text-decoration: none;
          font-size: 10px;
          font-weight: 800;
        }

        .booking-view:hover {
          color: white;
          background: ${GREEN};
        }

        /* RESPONSIVE */

        @media (max-width: 1050px) {
          .hero-inner {
            grid-template-columns: 1fr;
            gap: 35px;
          }

          .hero-copy {
            text-align: center;
          }

          .hero-copy > p {
            margin: auto;
          }

          .hero-stats {
            justify-content: center;
          }

          .hero-visual {
            min-height: 430px;
          }

          .trip-layout {
            grid-template-columns: 210px minmax(0, 1fr);
          }
        }

        @media (max-width: 850px) {
          .trip-layout {
            grid-template-columns: 1fr;
          }

          .filter-card {
            position: static;
          }

          .trip-grid {
            grid-template-columns: repeat(2, minmax(0,1fr));
          }

          .search-panel {
            grid-template-columns: 1fr;
            padding: 15px;
          }

          .search-divider {
            display: none;
          }

          .search-button {
            justify-content: center;
          }

          .booking-grid {
            grid-template-columns: 1fr;
          }
        }

        @media (max-width: 600px) {
          .explore-page {
            padding-top: 60px;
          }

          .hero-inner {
            padding: 48px 18px 55px;
          }

          .hero-copy h1 {
            font-size: 42px;
          }

          .hero-copy > p {
            font-size: 14px;
          }

          .hero-stats {
            gap: 12px;
          }

          .hero-stats strong {
            font-size: 17px;
          }

          .hero-stats span {
            font-size: 9px;
          }

          .hero-visual {
            min-height: 360px;
          }

          .hero-image-card {
            height: 370px;
            border-radius: 25px;
          }

          .content-wrapper {
            padding: 0 15px 50px;
          }

          .experience-tabs {
            width: 100%;
          }

          .experience-tabs button {
            flex: 1;
            justify-content: center;
          }

          .section-heading,
          .trips-heading {
            align-items: flex-start;
            flex-direction: column;
          }

          .trip-grid {
            grid-template-columns: 1fr;
          }

          .trip-image {
            height: 230px;
          }

          .my-trips-hero {
            padding: 25px;
          }

          .my-trips-hero h1 {
            font-size: 27px;
          }

          .my-trip-illustration {
            display: none;
          }

          .category-section {
            margin-top: 38px;
          }
        }
      `}</style>
    </div>
  );
}