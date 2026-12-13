import React, { useState, useEffect } from "react";
import { BACKEND_URL } from "../../lib/api";
import { useAuth } from "../../contexts/AuthContext";
import {
  Bell,
  Calendar,
  Compass,
  Check,
  Info,
  ExternalLink,
  Sparkles,
  ArrowRight,
  Clock3,
  CheckCircle2,
} from "lucide-react";
import { toast, Toaster } from "sonner";
import AdminLayout from "../../components/admin/AdminLayout";
import { Link, useNavigate, useLocation } from "react-router-dom";

export default function Notifications() {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("All");

  const [readIds, setReadIds] = useState(() => {
    try {
      return JSON.parse(
        localStorage.getItem("theesai_read_notifications") || "[]"
      );
    } catch {
      return [];
    }
  });

  /* -----------------------------------------------------------
     ROLE BASED NOTIFICATION ROUTING
  ----------------------------------------------------------- */

  useEffect(() => {
    if (!currentUser) return;

    const role = (currentUser.role || "").toLowerCase();
    const currentPath = location.pathname;

    let expectedPath = "/notifications";

    if (role === "admin") {
      expectedPath = "/admin/notifications";
    } else if (role === "superadmin" || role === "super_admin") {
      expectedPath = "/super-admin/notifications";
    }

    const notificationPaths = [
      "/notifications",
      "/admin/notifications",
      "/super-admin/notifications",
      "/superadmin/notifications",
    ];

    if (
      notificationPaths.includes(currentPath) &&
      currentPath !== expectedPath
    ) {
      navigate(expectedPath, { replace: true });
    }
  }, [currentUser, navigate, location.pathname]);

  /* -----------------------------------------------------------
     FETCH NOTIFICATIONS
  ----------------------------------------------------------- */

  useEffect(() => {
    fetchNotifications();
  }, [currentUser]);

  const fetchNotifications = async () => {
    setLoading(true);

    try {
      const emailParam = currentUser?.email
        ? `?email=${encodeURIComponent(currentUser.email)}`
        : "";

      const res = await fetch(
        `${BACKEND_URL}/api/notifications${emailParam}`
      );

      if (res.ok) {
        const data = await res.json();

        const sorted = (data.notifications || []).sort(
          (a, b) =>
            new Date(b.created_at || 0) -
            new Date(a.created_at || 0)
        );

        setNotifications(sorted);
      } else {
        toast.error("Failed to load notifications history");
      }
    } catch (err) {
      console.error(err);
      toast.error("Error communicating with notifications backend");
    } finally {
      setLoading(false);
    }
  };

  /* -----------------------------------------------------------
     READ / UNREAD
  ----------------------------------------------------------- */

  const markAllRead = () => {
    const allIds = notifications.map(
      (n) => n.id || n.trip_id
    );

    setReadIds(allIds);

    localStorage.setItem(
      "theesai_read_notifications",
      JSON.stringify(allIds)
    );

    toast.success("All notifications marked as read");
  };

  const markAsRead = (id) => {
    if (!id || readIds.includes(id)) return;

    const next = [...readIds, id];

    setReadIds(next);

    localStorage.setItem(
      "theesai_read_notifications",
      JSON.stringify(next)
    );
  };

  /* -----------------------------------------------------------
     CATEGORY
  ----------------------------------------------------------- */

  const getCategory = (notification) => {
    const title = (notification.title || "").toLowerCase();
    const message = (notification.message || "").toLowerCase();

    if (notification.trip_id) {
      return "Trips";
    }

    if (
      title.includes("booking") ||
      message.includes("booking") ||
      title.includes("ticket") ||
      message.includes("ticket") ||
      title.includes("seat") ||
      message.includes("seat")
    ) {
      return "Bookings";
    }

    return "System";
  };

  const allCount = notifications.length;

  const tripsCount = notifications.filter(
    (n) => getCategory(n) === "Trips"
  ).length;

  const bookingsCount = notifications.filter(
    (n) => getCategory(n) === "Bookings"
  ).length;

  const systemCount = notifications.filter(
    (n) => getCategory(n) === "System"
  ).length;

  const unreadCount = notifications.filter(
    (n) => !readIds.includes(n.id || n.trip_id)
  ).length;

  const filteredNotifications = notifications.filter((n) => {
    if (activeTab === "All") return true;

    return getCategory(n) === activeTab;
  });

  const isAdminOrOrganizer =
    currentUser &&
    (currentUser.role === "admin" ||
      currentUser.role === "superadmin");

  /* -----------------------------------------------------------
     CATEGORY CONFIG
  ----------------------------------------------------------- */

  const getCategoryConfig = (category) => {
    if (category === "Trips") {
      return {
        Icon: Compass,
        iconClass: "notification-trip-icon",
        labelClass: "notification-trip-label",
      };
    }

    if (category === "Bookings") {
      return {
        Icon: Calendar,
        iconClass: "notification-booking-icon",
        labelClass: "notification-booking-label",
      };
    }

    return {
      Icon: Info,
      iconClass: "notification-system-icon",
      labelClass: "notification-system-label",
    };
  };

  /* -----------------------------------------------------------
     NOTIFICATION CONTENT
  ----------------------------------------------------------- */

  const renderContent = () => {
    if (loading) {
      return (
        <div className="notification-loading">
          <div className="premium-loader">
            <Bell size={20} />
          </div>

          <p>Loading your notifications...</p>

          <span>Please wait a moment</span>
        </div>
      );
    }

    return (
      <div className="notification-content">
        {/* CATEGORY TABS */}

        <div className="notification-tabs-wrapper">
          <div className="notification-tabs">
            {[
              {
                id: "All",
                label: "All",
                count: allCount,
              },
              {
                id: "Trips",
                label: "Trips",
                count: tripsCount,
              },
              {
                id: "Bookings",
                label: "Bookings",
                count: bookingsCount,
              },
              {
                id: "System",
                label: "System",
                count: systemCount,
              },
            ].map((tab) => {
              const isActive = activeTab === tab.id;

              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`notification-tab ${
                    isActive ? "active" : ""
                  }`}
                >
                  <span>{tab.label}</span>

                  <span className="tab-count">
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          {unreadCount > 0 && (
            <div className="unread-summary">
              <span className="unread-dot" />
              {unreadCount} unread
            </div>
          )}
        </div>

        {/* NOTIFICATIONS */}

        {filteredNotifications.length === 0 ? (
          <div className="empty-notifications">
            <div className="empty-bell">
              <Bell size={25} />
            </div>

            <h3>No notifications yet</h3>

            <p>
              You're all caught up. Check back later for
              important travel updates.
            </p>

            <div className="empty-status">
              <CheckCircle2 size={15} />
              Everything is up to date
            </div>
          </div>
        ) : (
          <div className="notification-list">
            {filteredNotifications.map((notification, index) => {
              const category = getCategory(notification);

              const notificationId =
                notification.id || notification.trip_id;

              const isUnread =
                !readIds.includes(notificationId);

              const config =
                getCategoryConfig(category);

              const IconComponent = config.Icon;

              const dateStr = notification.created_at
                ? new Date(
                    notification.created_at
                  ).toLocaleString()
                : "";

              return (
                <article
                  key={notification.id || `${notificationId}-${index}`}
                  onClick={() => markAsRead(notificationId)}
                  className={`notification-card ${
                    isUnread ? "unread" : ""
                  }`}
                >
                  {/* UNREAD ACCENT */}

                  {isUnread && (
                    <div className="unread-accent" />
                  )}

                  {/* ICON */}

                  <div
                    className={`notification-icon ${config.iconClass}`}
                  >
                    <IconComponent size={20} />
                  </div>

                  {/* BODY */}

                  <div className="notification-body">
                    <div className="notification-top">
                      <div className="notification-meta">
                        <span
                          className={`category-label ${config.labelClass}`}
                        >
                          {category}
                        </span>

                        {isUnread && (
                          <span className="new-badge">
                            NEW
                          </span>
                        )}
                      </div>

                      {dateStr && (
                        <span className="notification-date">
                          <Clock3 size={12} />
                          {dateStr}
                        </span>
                      )}
                    </div>

                    <h3>{notification.title}</h3>

                    <p>{notification.message}</p>

                    <div className="notification-footer">
                      {notification.organizer_id && (
                        <div className="organizer-info">
                          Updated by coordinator:
                          <strong>
                            {notification.organizer_id}
                          </strong>
                        </div>
                      )}

                      {notification.trip_id && (
                        <Link
                          to={`/trips/${notification.trip_id}`}
                          onClick={(e) => e.stopPropagation()}
                          className="view-trip-btn"
                        >
                          View Trip
                          <ExternalLink size={13} />
                        </Link>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  /* -----------------------------------------------------------
     ADMIN / ORGANIZER VIEW
  ----------------------------------------------------------- */

  if (isAdminOrOrganizer) {
    return (
      <AdminLayout
        title=""
        subtitle=""
        actions={null}
      >
        <Toaster
          position="top-right"
          theme="light"
          richColors
        />

        <div className="premium-notifications-page">
          {/* HERO */}

          <section className="notifications-hero">
            <div className="notifications-hero-content">
              <div className="hero-eyebrow">
                <span className="hero-dot" />
                TRAVEL INTELLIGENCE
              </div>

              <h1>
                Stay in the loop,
                <span>without the noise.</span>
              </h1>

              <p>
                Important updates about your trips,
                bookings and travel operations — organized
                in one simple place.
              </p>

              <div className="hero-status">
                <div className="status-icon">
                  <Bell size={17} />
                </div>

                <div>
                  <strong>
                    {unreadCount > 0
                      ? `${unreadCount} new ${
                          unreadCount === 1
                            ? "update"
                            : "updates"
                        }`
                      : "You're all caught up"}
                  </strong>

                  <span>
                    {unreadCount > 0
                      ? "Review your latest notifications below."
                      : "No new notifications require your attention."}
                  </span>
                </div>
              </div>
            </div>

            <div className="hero-decoration">
              <div className="hero-ring ring-one" />
              <div className="hero-ring ring-two" />

              <div className="hero-bell">
                <Bell size={34} />
              </div>

              <div className="floating-chip chip-one">
                <Sparkles size={14} />
                Smart updates
              </div>

              <div className="floating-chip chip-two">
                <CheckCircle2 size={14} />
                Up to date
              </div>
            </div>
          </section>

          {/* MAIN CARD */}

          <section className="notifications-main-card">
            <div className="main-card-heading">
              <div>
                <div className="section-kicker">
                  YOUR UPDATES
                </div>

                <h2>Notifications</h2>

                <p>
                  Everything important from your travel
                  workspace.
                </p>
              </div>

              {notifications.length > 0 && (
                <button
                  onClick={markAllRead}
                  className="mark-all-btn"
                >
                  <Check size={16} />
                  Mark all as read
                </button>
              )}
            </div>

            {renderContent()}
          </section>
        </div>

        <style>{premiumStyles}</style>
      </AdminLayout>
    );
  }

  /* -----------------------------------------------------------
     REGULAR USER VIEW
  ----------------------------------------------------------- */

  return (
    <div className="regular-notifications-wrapper">
      <Toaster
        position="top-right"
        theme="light"
        richColors
      />

      <div className="premium-notifications-page regular-page">
        <section className="notifications-hero">
          <div className="notifications-hero-content">
            <div className="hero-eyebrow">
              <span className="hero-dot" />
              TRAVEL INTELLIGENCE
            </div>

            <h1>
              Stay in the loop,
              <span>without the noise.</span>
            </h1>

            <p>
              Important updates about your trips, bookings
              and travel plans — all in one place.
            </p>

            <div className="hero-status">
              <div className="status-icon">
                <Bell size={17} />
              </div>

              <div>
                <strong>
                  {unreadCount > 0
                    ? `${unreadCount} new ${
                        unreadCount === 1
                          ? "update"
                          : "updates"
                      }`
                    : "You're all caught up"}
                </strong>

                <span>
                  Your latest travel updates appear below.
                </span>
              </div>
            </div>
          </div>

          <div className="hero-decoration">
            <div className="hero-ring ring-one" />
            <div className="hero-ring ring-two" />

            <div className="hero-bell">
              <Bell size={34} />
            </div>
          </div>
        </section>

        <section className="notifications-main-card">
          <div className="main-card-heading">
            <div>
              <div className="section-kicker">
                YOUR UPDATES
              </div>

              <h2>Notifications</h2>

              <p>
                Stay updated with your travel activity.
              </p>
            </div>

            {notifications.length > 0 && (
              <button
                onClick={markAllRead}
                className="mark-all-btn"
              >
                <Check size={16} />
                Mark all as read
              </button>
            )}
          </div>

          {renderContent()}
        </section>
      </div>

      <style>{premiumStyles}</style>
    </div>
  );
}

/* ===========================================================
   PREMIUM LANDING PAGE STYLE
=========================================================== */

const premiumStyles = `
  .premium-notifications-page {
    --ink: #142019;
    --soft: #eef3ee;
    --muted: #69736d;
    --line: #e3e9e4;
    --lime: #d8f36a;
    width: 100%;
    max-width: 1440px;
    margin: 0 auto;
    padding: 0 0 3rem;
    color: var(--ink);
  }

  .regular-notifications-wrapper {
    min-height: 100vh;
    background: #f7f9f7;
    padding: 6rem 1.25rem 3rem;
  }

  .regular-page {
    max-width: 1180px;
  }

  /* HERO */

  .notifications-hero {
    min-height: 330px;
    border-radius: 32px;
    padding: 3rem 3.2rem;
    margin-bottom: 1.25rem;
    color: #fff;
    overflow: hidden;
    position: relative;
    display: flex;
    align-items: center;
    justify-content: space-between;

    background:
      radial-gradient(
        circle at 82% 28%,
        rgba(216,243,106,.16),
        transparent 27%
      ),
      linear-gradient(
        135deg,
        #142019 0%,
        #1c2b22 60%,
        #26392d 100%
      );

    box-shadow:
      0 18px 55px rgba(20,32,25,.13);
  }

  .notifications-hero::after {
    content: "";
    position: absolute;
    width: 390px;
    height: 390px;
    border: 1px solid rgba(255,255,255,.07);
    border-radius: 50%;
    right: 5%;
    top: -180px;
  }

  .notifications-hero-content {
    position: relative;
    z-index: 3;
    max-width: 700px;
  }

  .hero-eyebrow {
    display: flex;
    align-items: center;
    gap: .5rem;
    color: #b8c4bc;
    font-size: .66rem;
    font-weight: 800;
    letter-spacing: .15em;
    margin-bottom: .8rem;
  }

  .hero-dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: var(--lime);
    box-shadow:
      0 0 0 5px rgba(216,243,106,.08);
  }

  .notifications-hero h1 {
    margin: 0;
    font-family: "Outfit", "Inter", sans-serif;
    font-size: clamp(2.25rem, 5vw, 4rem);
    line-height: .98;
    letter-spacing: -.055em;
    font-weight: 600;
  }

  .notifications-hero h1 span {
    display: block;
    color: var(--lime);
  }

  .notifications-hero p {
    max-width: 620px;
    margin: 1.15rem 0 0;
    color: #b9c3bc;
    font-size: .92rem;
    line-height: 1.7;
  }

  .hero-status {
    display: inline-flex;
    align-items: center;
    gap: .7rem;
    margin-top: 1.4rem;
    padding: .7rem .85rem;
    border-radius: 15px;
    background: rgba(255,255,255,.07);
    border:
      1px solid rgba(255, 255, 255, 0.1);

    backdrop-filter: blur(12px);
  }

  .status-icon {
    width: 34px;
    height: 34px;

    border-radius: 11px;

    display: grid;
    place-items: center;

    background:
      rgba(216, 243, 106, 0.12);

    color: var(--lime);
  }

  .hero-status strong,
  .hero-status span {
    display: block;
  }

  .hero-status strong {
    font-size: 0.72rem;
    font-weight: 750;
  }

  .hero-status span {
    color: #aebbb3;
    font-size: 0.62rem;
    margin-top: 0.12rem;
  }

  /* =========================
     HERO DECORATION
  ========================= */

  .hero-decoration {
    width: 270px;
    height: 250px;

    position: relative;

    flex-shrink: 0;

    display: grid;
    place-items: center;

    z-index: 2;
  }

  .hero-ring {
    position: absolute;

    border-radius: 50%;

    border:
      1px solid rgba(216, 243, 106, 0.18);
  }

  .ring-one {
    width: 180px;
    height: 180px;
  }

  .ring-two {
    width: 235px;
    height: 235px;

    border-color:
      rgba(255, 255, 255, 0.07);
  }

  .hero-bell {
    width: 86px;
    height: 86px;

    border-radius: 28px;

    display: grid;
    place-items: center;

    color: var(--lime);

    background:
      rgba(216, 243, 106, 0.11);

    border:
      1px solid rgba(216, 243, 106, 0.22);

    box-shadow:
      0 20px 50px rgba(0, 0, 0, 0.14);
  }

  .floating-chip {
    position: absolute;

    display: flex;
    align-items: center;

    gap: 0.4rem;

    padding: 0.55rem 0.7rem;

    border-radius: 12px;

    background:
      rgba(255, 255, 255, 0.08);

    border:
      1px solid rgba(255, 255, 255, 0.11);

    backdrop-filter: blur(12px);

    color: #edf3ee;

    font-size: 0.64rem;
    font-weight: 700;
  }

  .floating-chip svg {
    color: var(--lime);
  }

  .chip-one {
    top: 20px;
    right: 0;
  }

  .chip-two {
    bottom: 18px;
    left: 0;
  }

  /* =========================
     MAIN CARD
  ========================= */

  .notifications-main-card {
    background: #fff;

    border:
      1px solid var(--line);

    border-radius: 30px;

    padding: 1.7rem;

    box-shadow:
      0 7px 28px rgba(20, 32, 25, 0.045);
  }

  .main-card-heading {
    display: flex;

    align-items: flex-end;

    justify-content: space-between;

    gap: 1rem;

    padding:
      0.2rem 0.25rem 1.35rem;

    border-bottom:
      1px solid #edf0ee;
  }

  .section-kicker {
    color: #78847c;

    font-size: 0.62rem;
    font-weight: 850;

    letter-spacing: 0.14em;

    margin-bottom: 0.35rem;
  }

  .main-card-heading h2 {
    margin: 0;

    font-family:
      "Outfit",
      "Inter",
      sans-serif;

    font-size: 1.55rem;

    letter-spacing: -0.04em;
  }

  .main-card-heading p {
    margin: 0.3rem 0 0;

    color: #8a958e;

    font-size: 0.72rem;
  }

  /* =========================
     MARK ALL BUTTON
  ========================= */

  .mark-all-btn {
    display: inline-flex;

    align-items: center;

    gap: 0.45rem;

    border:
      1px solid #dce3dd;

    background: #fff;

    color: #536057;

    border-radius: 13px;

    padding: 0.65rem 0.85rem;

    font-size: 0.7rem;
    font-weight: 750;

    cursor: pointer;

    transition:
      all 0.2s;
  }

  .mark-all-btn:hover {
    background: var(--ink);

    color: #fff;

    border-color: var(--ink);

    transform: translateY(-1px);
  }

  .mark-all-btn svg {
    color: #6f8a20;
  }

  .mark-all-btn:hover svg {
    color: var(--lime);
  }

  /* =========================
     CONTENT
  ========================= */

  .notification-content {
    padding-top: 1.15rem;
  }

  /* =========================
     TABS
  ========================= */

  .notification-tabs-wrapper {
    display: flex;

    align-items: center;

    justify-content: space-between;

    gap: 1rem;

    margin-bottom: 1.15rem;
  }

  .notification-tabs {
    display: flex;

    align-items: center;

    flex-wrap: wrap;

    gap: 0.45rem;
  }

  .notification-tab {
    border: 1px solid transparent;

    background: #f0f3f0;

    color: #68736c;

    border-radius: 999px;

    padding:
      0.55rem 0.72rem
      0.55rem 0.85rem;

    display: inline-flex;

    align-items: center;

    gap: 0.45rem;

    font-size: 0.68rem;
    font-weight: 750;

    cursor: pointer;

    transition:
      all 0.2s;
  }

  .notification-tab:hover {
    background: #e7ece8;

    color: var(--ink);
  }

  .notification-tab.active {
    background: var(--ink);

    color: #fff;

    box-shadow:
      0 7px 18px rgba(20, 32, 25, 0.11);
  }

  .tab-count {
    min-width: 19px;
    height: 19px;

    padding: 0 0.32rem;

    border-radius: 999px;

    display: inline-grid;

    place-items: center;

    background:
      rgba(20, 32, 25, 0.07);

    font-size: 0.58rem;
  }

  .notification-tab.active .tab-count {
    background:
      rgba(216, 243, 106, 0.16);

    color: var(--lime);
  }

  .unread-summary {
    display: flex;

    align-items: center;

    gap: 0.4rem;

    color: #78847c;

    font-size: 0.65rem;
    font-weight: 700;

    white-space: nowrap;
  }

  .unread-dot {
    width: 7px;
    height: 7px;

    border-radius: 50%;

    background: #83a21e;

    box-shadow:
      0 0 0 4px #eef5d8;
  }
      /* =========================
     LOADING
  ========================= */

  .notification-loading {
    min-height: 300px;

    display: flex;

    align-items: center;

    justify-content: center;

    flex-direction: column;

    color: #78847c;
  }

  .premium-loader {
    width: 48px;
    height: 48px;

    display: grid;

    place-items: center;

    border-radius: 16px;

    background: var(--soft);

    color: #66801e;

    animation:
      premiumPulse 1.3s
      ease-in-out
      infinite;
  }

  .notification-loading p {
    margin:
      1rem 0 0.15rem;

    font-size: 0.78rem;

    font-weight: 750;

    color: #4e5a52;
  }

  .notification-loading span {
    font-size: 0.65rem;

    color: #9aa39d;
  }

  @keyframes premiumPulse {
    0%,
    100% {
      transform: scale(1);
      opacity: 0.7;
    }

    50% {
      transform: scale(1.08);
      opacity: 1;
    }
  }

  /* =========================
     NOTIFICATION LIST
  ========================= */

  .notification-list {
    display: flex;

    flex-direction: column;

    gap: 0.7rem;
  }

  .notification-card {
    position: relative;

    display: flex;

    gap: 0.9rem;

    padding: 1rem;

    border:
      1px solid #e7ebe8;

    border-radius: 21px;

    background: #fff;

    cursor: pointer;

    overflow: hidden;

    transition:
      transform 0.2s,
      border-color 0.2s,
      box-shadow 0.2s,
      background 0.2s;
  }

  .notification-card:hover {
    transform: translateY(-2px);

    border-color: #d1dbd3;

    box-shadow:
      0 12px 30px
      rgba(20, 32, 25, 0.065);
  }

  .notification-card.unread {
    background: #f8fbf5;

    border-color: #dce8ce;
  }

  .unread-accent {
    position: absolute;

    left: 0;
    top: 0;
    bottom: 0;

    width: 4px;

    background: #91ae27;
  }

  /* =========================
     NOTIFICATION ICONS
  ========================= */

  .notification-icon {
    width: 46px;
    height: 46px;

    flex-shrink: 0;

    border-radius: 15px;

    display: grid;

    place-items: center;

    border: 1px solid transparent;
  }

  .notification-trip-icon {
    color: #66801e;

    background: #edf5d9;

    border-color: #dfebc6;
  }

  .notification-booking-icon {
    color: #a87516;

    background: #fbf4df;

    border-color: #eee2bd;
  }

  .notification-system-icon {
    color: #3973b7;

    background: #edf4fb;

    border-color: #dce9f5;
  }

  /* =========================
     BODY
  ========================= */

  .notification-body {
    min-width: 0;

    flex: 1;
  }

  .notification-top {
    display: flex;

    align-items: center;

    justify-content: space-between;

    gap: 0.8rem;
  }

  .notification-meta {
    display: flex;

    align-items: center;

    gap: 0.4rem;

    flex-wrap: wrap;
  }

  .category-label {
    display: inline-flex;

    align-items: center;

    padding:
      0.27rem 0.48rem;

    border-radius: 999px;

    font-size: 0.55rem;

    font-weight: 850;

    letter-spacing: 0.08em;

    text-transform: uppercase;
  }

  .notification-trip-label {
    color: #66801e;
    background: #edf5d9;
  }

  .notification-booking-label {
    color: #a87516;
    background: #fbf4df;
  }

  .notification-system-label {
    color: #3973b7;
    background: #edf4fb;
  }

  .new-badge {
    padding:
      0.25rem 0.43rem;

    border-radius: 999px;

    color: #5d7419;

    background: #e8f2c9;

    font-size: 0.5rem;

    font-weight: 900;

    letter-spacing: 0.08em;
  }

  .notification-date {
    display: flex;

    align-items: center;

    gap: 0.3rem;

    color: #9aa39d;

    font-size: 0.59rem;

    white-space: nowrap;
  }

  .notification-card h3 {
    margin:
      0.5rem 0 0.25rem;

    color: #18211c;

    font-family:
      "Outfit",
      "Inter",
      sans-serif;

    font-size: 0.9rem;

    line-height: 1.35;

    letter-spacing: -0.015em;
  }

  .notification-card p {
    margin: 0;

    color: #707b73;

    font-size: 0.71rem;

    line-height: 1.65;
  }

  /* =========================
     FOOTER
  ========================= */

  .notification-footer {
    display: flex;

    align-items: center;

    justify-content: space-between;

    gap: 0.8rem;

    flex-wrap: wrap;

    margin-top: 0.7rem;
  }

  .organizer-info {
    color: #9aa39d;

    font-size: 0.59rem;
  }

  .organizer-info strong {
    color: #5f6b63;

    font-family: monospace;

    margin-left: 0.3rem;
  }

  .view-trip-btn {
    display: inline-flex;

    align-items: center;

    gap: 0.4rem;

    padding:
      0.5rem 0.68rem;

    border-radius: 11px;

    background: var(--ink);

    color: #fff;

    text-decoration: none;

    font-size: 0.61rem;

    font-weight: 800;

    transition:
      all 0.2s;
  }

  .view-trip-btn:hover {
    background: #24352b;

    transform: translateY(-1px);
  }

  .view-trip-btn svg {
    color: var(--lime);
  }

  /* =========================
     EMPTY STATE
  ========================= */

  .empty-notifications {
    min-height: 330px;

    display: flex;

    flex-direction: column;

    align-items: center;

    justify-content: center;

    text-align: center;

    padding: 2rem;

    background: #fafcfb;

    border:
      1px dashed #dce3de;

    border-radius: 23px;
  }

  .empty-bell {
    width: 58px;
    height: 58px;

    border-radius: 20px;

    display: grid;

    place-items: center;

    background: var(--soft);

    color: #718d20;

    margin-bottom: 0.8rem;
  }

  .empty-notifications h3 {
    margin: 0;

    font-family:
      "Outfit",
      "Inter",
      sans-serif;

    font-size: 1.05rem;
  }

  .empty-notifications p {
    max-width: 390px;

    margin:
      0.4rem 0 1rem;

    color: #8b958f;

    font-size: 0.72rem;

    line-height: 1.65;
  }

  .empty-status {
    display: inline-flex;

    align-items: center;

    gap: 0.4rem;

    color: #66801e;

    background: #edf5d9;

    padding:
      0.5rem 0.7rem;

    border-radius: 999px;

    font-size: 0.6rem;

    font-weight: 750;
  }
    /* =========================
     RESPONSIVE
  ========================= */

  @media (max-width: 1000px) {
    .hero-decoration {
      opacity: 0.7;

      transform: scale(0.88);

      margin-right: -1rem;
    }

    .notifications-hero {
      padding: 2.5rem;
    }
  }

  @media (max-width: 800px) {
    .notifications-hero {
      min-height: auto;

      padding:
        2rem 1.5rem;
    }

    .hero-decoration {
      display: none;
    }

    .main-card-heading {
      align-items: flex-start;

      flex-direction: column;
    }

    .mark-all-btn {
      align-self: flex-start;
    }

    .notification-tabs-wrapper {
      align-items: flex-start;

      flex-direction: column;
    }

    .unread-summary {
      margin-left: 0.2rem;
    }
  }

  @media (max-width: 600px) {
    .premium-notifications-page {
      padding-bottom: 2rem;
    }

    .regular-notifications-wrapper {
      padding:
        5rem 0.7rem 2rem;
    }

    .notifications-hero {
      border-radius: 24px;

      padding:
        1.7rem 1.25rem;
    }

    .notifications-hero h1 {
      font-size: 2.45rem;
    }

    .notifications-main-card {
      border-radius: 23px;

      padding: 1rem;
    }

    .main-card-heading {
      padding:
        0.2rem 0.15rem 1rem;
    }

    .notification-card {
      padding: 0.8rem;

      gap: 0.65rem;

      border-radius: 18px;
    }

    .notification-icon {
      width: 40px;
      height: 40px;

      border-radius: 13px;
    }

    .notification-top {
      align-items: flex-start;

      flex-direction: column;

      gap: 0.4rem;
    }

    .notification-date {
      order: 2;
    }

    .notification-card h3 {
      font-size: 0.82rem;
    }

    .notification-card p {
      font-size: 0.68rem;
    }

    .notification-footer {
      align-items: flex-start;

      flex-direction: column;
    }

    .view-trip-btn {
      width: 100%;

      justify-content: center;
    }
  }
`;