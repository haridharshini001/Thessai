import React, { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import { BACKEND_URL } from "../../lib/api";
import {
  LayoutDashboard, Briefcase, PlusCircle, BookOpen, Users,
  Radio, Bell, LogOut, ChevronRight, Menu, X, Building2,
  Settings, User, Map, AlertCircle
} from "lucide-react";

/* ─── Role-specific nav configs ─────────────────────────────────────── */
const ADMIN_NAV = [
  { to: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/admin/trips",     label: "Trips",     icon: Briefcase },
  { to: "/admin/create-trip", label: "Create Trip", icon: PlusCircle },
  { to: "/admin/bookings",  label: "Bookings",  icon: BookOpen },
  { to: "/admin/passengers",label: "Passengers",icon: Users },
  { to: "/admin/broadcast", label: "Broadcast", icon: Radio },
  { to: "/admin/notifications", label: "Notifications", icon: Bell },
];

const ACCENT = "#16a34a"; // TheesAI green
const ACCENT_LIGHT = "rgba(22,163,74,0.12)";
const ACCENT_BORDER = "rgba(22,163,74,0.25)";

export default function AdminLayout({ children, title, subtitle, actions }) {
  const { currentUser, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const role = currentUser?.role || "admin";
  const isAdmin = role === "admin" || role === "superadmin";
  const getNotificationsPath = () => {
    const r = (role || "").toLowerCase();
    if (r === "admin") return "/admin/notifications";
    if (r === "superadmin" || r === "super_admin") return "/super-admin/notifications";
    return "/notifications";
  };
  const navItems = ADMIN_NAV.map(item => {
    if (item.label === "Notifications") {
      return { ...item, to: getNotificationsPath() };
    }
    return item;
  });

  const orgName = currentUser?.organization_id
    ? currentUser.organization_id.replace(/_/g, " ").replace(/\b\w/g, l => l.toUpperCase())
    : "TheesAI";

  const roleLabel = role === "admin" ? "Admin" : "Super Admin";

  const handleLogout = () => { logout(); navigate("/"); };

  const [notifications, setNotifications] = useState([]);
  const [readIds, setReadIds] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("theesai_read_notifications") || "[]");
    } catch {
      return [];
    }
  });
  const [showDropdown, setShowDropdown] = useState(false);

  useEffect(() => {
    if (!currentUser?.email) return;
    const fetchNotifications = async () => {
      try {
        const res = await fetch(`${BACKEND_URL}/api/notifications?email=${encodeURIComponent(currentUser.email)}`);
        if (res.ok) {
          const data = await res.json();
          setNotifications(data.notifications || []);
        }
      } catch (err) {
        console.error(err);
      }
    };
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 20000);
    return () => clearInterval(interval);
  }, [currentUser?.email]);

  useEffect(() => {
    if (!showDropdown) return;
    const close = () => setShowDropdown(false);
    const timer = setTimeout(() => {
      window.addEventListener("click", close);
    }, 0);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("click", close);
    };
  }, [showDropdown]);

  const unreadCount = notifications.filter(n => !readIds.includes(n.id || n.trip_id)).length;

  const markAsRead = (id) => {
    if (!readIds.includes(id)) {
      const next = [...readIds, id];
      setReadIds(next);
      localStorage.setItem("theesai_read_notifications", JSON.stringify(next));
    }
  };

  const markAllRead = () => {
    const allIds = notifications.map((n) => n.id || n.trip_id);
    setReadIds(allIds);
    localStorage.setItem("theesai_read_notifications", JSON.stringify(allIds));
  };

  const NavItem = ({ item }) => {
    const active = location.pathname === item.to;
    const Icon = item.icon;
    return (
      <Link
        to={item.to}
        onClick={() => setSidebarOpen(false)}
        style={{
          display: "flex", alignItems: "center", gap: "0.75rem",
          padding: "0.62rem 1rem",
          borderRadius: "10px",
          textDecoration: "none",
          fontSize: "0.875rem",
          fontWeight: active ? 700 : 500,
          color: active ? ACCENT : "#374151",
          background: active ? ACCENT_LIGHT : "transparent",
          border: `1px solid ${active ? ACCENT_BORDER : "transparent"}`,
          transition: "all 0.15s",
          marginBottom: "2px",
        }}
        onMouseEnter={e => { if (!active) { e.currentTarget.style.background = "#f0fdf4"; e.currentTarget.style.color = ACCENT; } }}
        onMouseLeave={e => { if (!active) { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "#374151"; } }}
      >
        <Icon size={17} />
        <span>{item.label}</span>
        {active && <ChevronRight size={14} style={{ marginLeft: "auto", opacity: 0.5 }} />}
      </Link>
    );
  };

  const Sidebar = () => (
    <aside style={{
      width: "240px", minWidth: "240px",
      background: "#fff",
      borderRight: "1px solid #e5e7eb",
      display: "flex", flexDirection: "column",
      height: "100vh", position: "sticky", top: 0,
      overflow: "hidden",
    }}>
      {/* Brand */}
      <div style={{ padding: "1.25rem 1.25rem 1rem", borderBottom: "1px solid #f3f4f6" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "0.5rem" }}>
          <div style={{
            width: "36px", height: "36px", borderRadius: "10px",
            background: `linear-gradient(135deg, ${ACCENT}, #15803d)`,
            display: "flex", alignItems: "center", justifyContent: "center",
            color: "#fff", fontWeight: 900, fontSize: "1rem", flexShrink: 0
          }}>T</div>
          <div>
            <div style={{ fontWeight: 800, fontSize: "0.95rem", color: "#111827", lineHeight: 1.2 }}>TheesAI</div>
            <div style={{ fontSize: "0.68rem", color: ACCENT, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em" }}>
              {roleLabel}
            </div>
          </div>
        </div>
        {/* Org tag */}
        <div style={{
          background: ACCENT_LIGHT, border: `1px solid ${ACCENT_BORDER}`,
          borderRadius: "8px", padding: "0.35rem 0.75rem",
          fontSize: "0.72rem", color: "#166534", fontWeight: 600,
          display: "flex", alignItems: "center", gap: "0.4rem"
        }}>
          <Building2 size={11} />
          {orgName}
        </div>
      </div>

      {/* Nav */}
      <nav style={{ flex: 1, overflowY: "auto", padding: "0.75rem 0.75rem" }}>
        <div style={{ fontSize: "0.65rem", fontWeight: 700, color: "#9ca3af", textTransform: "uppercase", letterSpacing: "0.08em", padding: "0 0.25rem", marginBottom: "0.5rem" }}>
          Navigation
        </div>
        {navItems.map(item => <NavItem key={item.to} item={item} />)}
      </nav>

      {/* User bottom */}
      <div style={{ borderTop: "1px solid #f3f4f6", padding: "0.75rem 1rem" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "0.6rem" }}>
          <div style={{
            width: "32px", height: "32px", borderRadius: "50%",
            background: `linear-gradient(135deg, ${ACCENT}, #15803d)`,
            display: "flex", alignItems: "center", justifyContent: "center",
            color: "#fff", fontWeight: 700, fontSize: "0.8rem", flexShrink: 0
          }}>
            {(currentUser?.displayName || currentUser?.email || "A")[0].toUpperCase()}
          </div>
          <div style={{ overflow: "hidden" }}>
            <div style={{ fontSize: "0.8rem", fontWeight: 700, color: "#111827", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              {currentUser?.displayName || currentUser?.email?.split("@")[0] || "Admin"}
            </div>
            <div style={{ fontSize: "0.68rem", color: "#6b7280", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              {currentUser?.email}
            </div>
          </div>
        </div>
        <button
          onClick={handleLogout}
          style={{
            width: "100%", display: "flex", alignItems: "center", gap: "0.5rem",
            padding: "0.5rem 0.75rem", borderRadius: "8px",
            background: "transparent", border: "1px solid #fee2e2",
            color: "#dc2626", fontSize: "0.8rem", fontWeight: 600, cursor: "pointer",
            transition: "all 0.15s"
          }}
          onMouseEnter={e => { e.currentTarget.style.background = "#fef2f2"; }}
          onMouseLeave={e => { e.currentTarget.style.background = "transparent"; }}
        >
          <LogOut size={14} /> Logout
        </button>
      </div>
    </aside>
  );

  return (
    <div style={{ display: "flex", minHeight: "100vh", background: "#f9fafb", fontFamily: "'Inter', sans-serif" }}>
      {/* Desktop Sidebar */}
      <div style={{ display: "none" }} className="admin-sidebar-desktop">
        <Sidebar />
      </div>

      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          style={{
            position: "fixed", inset: 0, background: "rgba(0,0,0,0.45)",
            zIndex: 999, display: "flex"
          }}
        >
          <div onClick={e => e.stopPropagation()} style={{ position: "relative", zIndex: 1000 }}>
            <Sidebar />
            <button
              onClick={() => setSidebarOpen(false)}
              style={{
                position: "absolute", top: "1rem", right: "-2.5rem",
                background: "#fff", border: "none", borderRadius: "50%",
                width: "32px", height: "32px", cursor: "pointer",
                display: "flex", alignItems: "center", justifyContent: "center",
                boxShadow: "0 2px 8px rgba(0,0,0,0.2)"
              }}
            >
              <X size={16} color="#111" />
            </button>
          </div>
        </div>
      )}

      {/* Main content */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
        {/* Top bar */}
        <header style={{
          height: "60px", background: "#fff",
          borderBottom: "1px solid #e5e7eb",
          display: "flex", alignItems: "center",
          padding: "0 1.5rem", gap: "1rem",
          position: "sticky", top: 0, zIndex: 50,
          boxShadow: "0 1px 3px rgba(0,0,0,0.04)"
        }}>
          {/* Mobile menu toggle */}
          <button
            onClick={() => setSidebarOpen(true)}
            className="admin-mobile-menu"
            style={{
              display: "none", background: "none", border: "1px solid #e5e7eb",
              borderRadius: "8px", padding: "0.35rem", cursor: "pointer"
            }}
          >
            <Menu size={20} color="#374151" />
          </button>

          {/* Desktop logo in top bar */}
          <Link to="/" style={{ display: "flex", alignItems: "center", gap: "0.5rem", textDecoration: "none" }}
            className="admin-topbar-logo">
            <div style={{
              width: "28px", height: "28px", borderRadius: "7px",
              background: `linear-gradient(135deg, ${ACCENT}, #15803d)`,
              display: "flex", alignItems: "center", justifyContent: "center",
              color: "#fff", fontWeight: 900, fontSize: "0.85rem"
            }}>T</div>
            <span style={{ fontWeight: 800, fontSize: "0.95rem", color: "#111827" }}>TheesAI</span>
          </Link>

          {/* Breadcrumb */}
          <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", color: "#9ca3af", fontSize: "0.82rem" }}>
            <span style={{ color: "#374151", fontWeight: 600 }}>{orgName}</span>
            <ChevronRight size={14} />
            <span style={{ color: ACCENT, fontWeight: 500 }}>{title || "Dashboard"}</span>
          </div>

          {/* Right of top bar */}
          <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: "0.75rem" }}>
            <div style={{ position: "relative" }}>
              <button 
                onClick={(e) => { e.stopPropagation(); setShowDropdown(!showDropdown); }}
                style={{
                  display: "flex", alignItems: "center", gap: "0.4rem",
                  padding: "0.4rem 0.75rem", borderRadius: "8px",
                  background: ACCENT_LIGHT, border: `1px solid ${ACCENT_BORDER}`,
                  color: "#166534", fontSize: "0.78rem", fontWeight: 600,
                  transition: "all 0.15s", cursor: "pointer"
                }}
              >
                <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
                  <Bell size={14} />
                  {unreadCount > 0 && (
                    <span style={{
                      position: "absolute", top: "-5px", right: "-6px",
                      background: "#ef4444", color: "#fff", fontSize: "9px",
                      borderRadius: "50%", padding: "2px 5px", lineHeight: 1,
                      fontWeight: 800
                    }}>
                      {unreadCount}
                    </span>
                  )}
                </div>
                <span className="admin-bell-label">Notifications</span>
              </button>

              {showDropdown && (
                <div style={{
                  position: "absolute", right: 0, top: "100%", marginTop: "0.5rem",
                  width: "280px", background: "#ffffff", border: "1px solid #e5e7eb",
                  borderRadius: "12px", boxShadow: "0 10px 15px -3px rgba(0,0,0,0.1), 0 4px 6px -2px rgba(0,0,0,0.05)",
                  zIndex: 1000, padding: "0.75rem 0.5rem", pointerEvents: "auto"
                }}>
                  <div style={{
                    display: "flex", justifyContent: "space-between", alignItems: "center",
                    padding: "0.25rem 0.5rem 0.5rem 0.5rem", borderBottom: "1px solid #f3f4f6"
                  }}>
                    <span style={{ fontSize: "0.8rem", fontWeight: 700, color: "#111827" }}>Notifications</span>
                    {unreadCount > 0 && (
                      <button 
                        onClick={() => { markAllRead(); setShowDropdown(false); }}
                        style={{ background: "none", border: "none", color: ACCENT, fontSize: "0.7rem", fontWeight: 600, cursor: "pointer", padding: 0 }}
                      >
                        Mark all as read
                      </button>
                    )}
                  </div>
                  <div style={{ maxHeight: "220px", overflowY: "auto", margin: "0.5rem 0" }}>
                    {notifications.length === 0 ? (
                      <div style={{ padding: "1.5rem", textAlign: "center", fontSize: "0.75rem", color: "#9ca3af" }}>
                        No notifications
                      </div>
                    ) : (
                      notifications.slice(0, 5).map((notif, idx) => {
                        const isUnread = !readIds.includes(notif.id || notif.trip_id);
                        return (
                          <div 
                            key={idx}
                            onClick={() => {
                              markAsRead(notif.id || notif.trip_id);
                              setShowDropdown(false);
                            }}
                            style={{
                              padding: "0.5rem 0.5rem", borderRadius: "6px", cursor: "pointer",
                              background: isUnread ? "rgba(22,163,74,0.04)" : "transparent",
                              transition: "background 0.1s", borderBottom: "1px solid #f9fafb",
                              textAlign: "left"
                            }}
                            onMouseEnter={e => e.currentTarget.style.background = "#f9fafb"}
                            onMouseLeave={e => e.currentTarget.style.background = isUnread ? "rgba(22,163,74,0.04)" : "transparent"}
                          >
                            <div style={{ display: "flex", justifyContent: "space-between", gap: "0.25rem" }}>
                              <span style={{
                                fontSize: "0.6rem", fontWeight: 700, textTransform: "uppercase",
                                color: notif.type === "booking" ? "#b45309" : "#1e40af"
                              }}>
                                {notif.type}
                              </span>
                              {isUnread && (
                                <span style={{ width: "6px", height: "6px", borderRadius: "50%", background: ACCENT }} />
                              )}
                            </div>
                            <div style={{ fontSize: "0.75rem", fontWeight: isUnread ? 700 : 500, color: "#1f2937", marginTop: "2px" }}>
                              {notif.title}
                            </div>
                            <div style={{ fontSize: "0.68rem", color: "#6b7280", marginTop: "1px", lineHeight: "1.2" }}>
                              {notif.message}
                            </div>
                            <div style={{ fontSize: "0.6rem", color: "#9ca3af", fontMono: true, marginTop: "4px" }}>
                              {notif.created_at ? new Date(notif.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                  <div style={{ padding: "0.25rem 0.5rem 0 0.5rem", borderTop: "1px solid #f3f4f6", textAlign: "center" }}>
                    <Link 
                      to={role === "admin" ? "/admin/notifications" : "/super-admin/notifications"} 
                      onClick={() => setShowDropdown(false)}
                      style={{ fontSize: "0.72rem", fontWeight: 700, color: ACCENT, textDecoration: "none" }}
                    >
                      View All Notifications
                    </Link>
                  </div>
                </div>
              )}
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
              <div style={{
                width: "32px", height: "32px", borderRadius: "50%",
                background: `linear-gradient(135deg, ${ACCENT}, #15803d)`,
                display: "flex", alignItems: "center", justifyContent: "center",
                color: "#fff", fontWeight: 700, fontSize: "0.8rem"
              }}>
                {(currentUser?.displayName || currentUser?.email || "A")[0].toUpperCase()}
              </div>
              <div className="admin-user-info">
                <div style={{ fontSize: "0.78rem", fontWeight: 700, color: "#111827" }}>
                  {currentUser?.displayName || currentUser?.email?.split("@")[0]}
                </div>
                <div style={{ fontSize: "0.65rem", color: "#6b7280" }}>{roleLabel}</div>
              </div>
            </div>
          </div>
        </header>

        {/* Page body */}
        <main style={{ flex: 1, overflowY: "auto", padding: "2rem 2rem" }}>
          {/* Page header */}
          {(title || subtitle || actions) && (
            <div style={{
              display: "flex", alignItems: "flex-start", justifyContent: "space-between",
              marginBottom: "1.75rem", flexWrap: "wrap", gap: "1rem"
            }}>
              <div>
                {title && (
                  <h1 style={{
                    fontSize: "1.6rem", fontWeight: 800, color: "#111827", margin: 0,
                    letterSpacing: "-0.02em"
                  }}>
                    {title}
                  </h1>
                )}
                {subtitle && (
                  <p style={{ fontSize: "0.85rem", color: "#6b7280", marginTop: "0.25rem", margin: "0.3rem 0 0" }}>
                    {subtitle}
                  </p>
                )}
              </div>
              {actions && <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>{actions}</div>}
            </div>
          )}

          {children}
        </main>
      </div>

      {/* Inline responsive styles */}
      <style>{`
        .admin-sidebar-desktop { display: flex !important; }
        .admin-mobile-menu { display: none !important; }
        .admin-topbar-logo { display: none !important; }
        .admin-bell-label { display: inline !important; }
        .admin-user-info { display: block !important; }
        @media (max-width: 768px) {
          .admin-sidebar-desktop { display: none !important; }
          .admin-mobile-menu { display: flex !important; }
          .admin-topbar-logo { display: flex !important; }
          .admin-bell-label { display: none !important; }
          .admin-user-info { display: none !important; }
          main { padding: 1.25rem 1rem !important; }
        }
      `}</style>
    </div>
  );
}

/* ─── Reusable primitives for new admin pages ─────────────────────────────── */

/** Premium metric card */
export function MetricCard({ icon: Icon, label, value, trend, color = ACCENT, bg }) {
  return (
    <div style={{
      background: bg || "#fff",
      border: "1px solid #e5e7eb",
      borderRadius: "14px",
      padding: "1.35rem 1.5rem",
      display: "flex", alignItems: "center", gap: "1rem",
      boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
      transition: "box-shadow 0.2s, border-color 0.2s",
    }}
      onMouseEnter={e => { e.currentTarget.style.boxShadow = "0 4px 12px rgba(0,0,0,0.08)"; e.currentTarget.style.borderColor = "#d1fae5"; }}
      onMouseLeave={e => { e.currentTarget.style.boxShadow = "0 1px 3px rgba(0,0,0,0.04)"; e.currentTarget.style.borderColor = "#e5e7eb"; }}
    >
      <div style={{
        width: "48px", height: "48px", borderRadius: "12px", flexShrink: 0,
        background: `${color}15`, border: `1px solid ${color}30`,
        display: "flex", alignItems: "center", justifyContent: "center",
        color,
      }}>
        {Icon && <Icon size={22} />}
      </div>
      <div>
        <div style={{ fontSize: "2rem", fontWeight: 800, color: "#111827", lineHeight: 1, letterSpacing: "-0.02em" }}>{value}</div>
        <div style={{ fontSize: "0.78rem", color: "#6b7280", marginTop: "0.2rem", fontWeight: 500 }}>{label}</div>
        {trend && <div style={{ fontSize: "0.7rem", color: ACCENT, fontWeight: 600, marginTop: "0.15rem" }}>{trend}</div>}
      </div>
    </div>
  );
}

/** Status badge */
export function StatusBadge({ status }) {
  const map = {
    confirmed:  { bg: "#dcfce7", color: "#166534", border: "#bbf7d0", text: "Confirmed" },
    active:     { bg: "#dcfce7", color: "#166534", border: "#bbf7d0", text: "Active" },
    published:  { bg: "#dbeafe", color: "#1d4ed8", border: "#bfdbfe", text: "Published" },
    pending:    { bg: "#fef9c3", color: "#854d0e", border: "#fde68a", text: "Pending" },
    draft:      { bg: "#f3f4f6", color: "#374151", border: "#e5e7eb", text: "Draft" },
    cancelled:  { bg: "#fee2e2", color: "#991b1b", border: "#fecaca", text: "Cancelled" },
    suspended:  { bg: "#fff7ed", color: "#9a3412", border: "#fed7aa", text: "Suspended" },
    completed:  { bg: "#f0fdf4", color: "#166534", border: "#bbf7d0", text: "Completed" },
    fully_booked: { bg: "#ffe4e6", color: "#be123c", border: "#fecdd3", text: "Fully Booked" },
  };
  const s = map[(status || "").toLowerCase()] || { bg: "#f3f4f6", color: "#374151", border: "#e5e7eb", text: status || "—" };
  return (
    <span style={{
      padding: "0.2rem 0.65rem", borderRadius: "20px",
      background: s.bg, color: s.color, border: `1px solid ${s.border}`,
      fontSize: "0.72rem", fontWeight: 700, letterSpacing: "0.03em",
      textTransform: "capitalize", whiteSpace: "nowrap"
    }}>
      {s.text}
    </span>
  );
}

/** Primary action button */
export function PrimaryBtn({ children, onClick, type = "button", disabled, icon: Icon, small }) {
  return (
    <button
      type={type} onClick={onClick} disabled={disabled}
      style={{
        display: "flex", alignItems: "center", gap: "0.45rem",
        padding: small ? "0.42rem 1rem" : "0.6rem 1.35rem",
        background: disabled ? "#d1fae5" : ACCENT,
        color: "#fff", border: "none", borderRadius: "9px",
        fontSize: small ? "0.78rem" : "0.86rem", fontWeight: 700,
        cursor: disabled ? "not-allowed" : "pointer",
        transition: "all 0.15s",
        boxShadow: disabled ? "none" : `0 2px 8px ${ACCENT}40`,
        letterSpacing: "0.01em"
      }}
      onMouseEnter={e => { if (!disabled) e.currentTarget.style.background = "#15803d"; }}
      onMouseLeave={e => { if (!disabled) e.currentTarget.style.background = ACCENT; }}
    >
      {Icon && <Icon size={small ? 14 : 16} />}
      {children}
    </button>
  );
}

/** Secondary/ghost button */
export function SecondaryBtn({ children, onClick, icon: Icon, small, danger }) {
  const clr = danger ? "#dc2626" : "#374151";
  const bg  = danger ? "#fef2f2" : "#f3f4f6";
  const brd = danger ? "#fca5a5" : "#e5e7eb";
  return (
    <button
      onClick={onClick}
      style={{
        display: "flex", alignItems: "center", gap: "0.4rem",
        padding: small ? "0.38rem 0.85rem" : "0.55rem 1.1rem",
        background: "transparent", border: `1px solid ${brd}`,
        color: clr, borderRadius: "8px",
        fontSize: small ? "0.76rem" : "0.83rem", fontWeight: 600,
        cursor: "pointer", transition: "all 0.15s"
      }}
      onMouseEnter={e => { e.currentTarget.style.background = bg; }}
      onMouseLeave={e => { e.currentTarget.style.background = "transparent"; }}
    >
      {Icon && <Icon size={small ? 13 : 15} />} {children}
    </button>
  );
}

/** Card wrapper */
export function Card({ children, style }) {
  return (
    <div style={{
      background: "#fff",
      border: "1px solid #e5e7eb",
      borderRadius: "14px",
      boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
      overflow: "hidden",
      ...style
    }}>
      {children}
    </div>
  );
}

/** Form input */
export function FormInput({ label, required, ...props }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "0.35rem" }}>
      {label && (
        <label style={{ fontSize: "0.78rem", fontWeight: 600, color: "#374151" }}>
          {label}{required && <span style={{ color: "#dc2626" }}> *</span>}
        </label>
      )}
      <input
        style={{
          padding: "0.6rem 0.85rem",
          border: "1px solid #d1d5db",
          borderRadius: "8px",
          fontSize: "0.87rem", color: "#111827",
          background: "#fff", outline: "none",
          transition: "border-color 0.15s, box-shadow 0.15s",
          width: "100%", boxSizing: "border-box"
        }}
        onFocus={e => { e.target.style.borderColor = ACCENT; e.target.style.boxShadow = `0 0 0 3px ${ACCENT}20`; }}
        onBlur={e => { e.target.style.borderColor = "#d1d5db"; e.target.style.boxShadow = "none"; }}
        {...props}
      />
    </div>
  );
}

/** Form select */
export function FormSelect({ label, required, children, ...props }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "0.35rem" }}>
      {label && (
        <label style={{ fontSize: "0.78rem", fontWeight: 600, color: "#374151" }}>
          {label}{required && <span style={{ color: "#dc2626" }}> *</span>}
        </label>
      )}
      <select
        style={{
          padding: "0.6rem 0.85rem",
          border: "1px solid #d1d5db",
          borderRadius: "8px",
          fontSize: "0.87rem", color: "#111827",
          background: "#fff", outline: "none",
          transition: "border-color 0.15s",
          width: "100%", boxSizing: "border-box"
        }}
        onFocus={e => { e.target.style.borderColor = ACCENT; }}
        onBlur={e => { e.target.style.borderColor = "#d1d5db"; }}
        {...props}
      >
        {children}
      </select>
    </div>
  );
}

/** Section header inside a card */
export function SectionHeader({ title, action }) {
  return (
    <div style={{
      display: "flex", alignItems: "center", justifyContent: "space-between",
      padding: "1rem 1.5rem", borderBottom: "1px solid #f3f4f6"
    }}>
      <h2 style={{ margin: 0, fontSize: "0.95rem", fontWeight: 700, color: "#111827" }}>{title}</h2>
      {action}
    </div>
  );
}

/** Spinner */
export function Spinner() {
  return (
    <div style={{ padding: "3rem", display: "flex", flexDirection: "column", alignItems: "center", gap: "0.75rem" }}>
      <div style={{
        width: "36px", height: "36px", border: "3px solid #d1fae5",
        borderTopColor: ACCENT, borderRadius: "50%",
        animation: "tal-spin 0.75s linear infinite"
      }} />
      <style>{`@keyframes tal-spin { to { transform: rotate(360deg); } }`}</style>
      <p style={{ margin: 0, color: "#6b7280", fontSize: "0.83rem" }}>Loading...</p>
    </div>
  );
}

/** Empty state */
export function EmptyState({ icon: Icon = AlertCircle, title, description }) {
  return (
    <div style={{ padding: "3rem 2rem", textAlign: "center" }}>
      <Icon size={40} color="#d1d5db" style={{ marginBottom: "0.75rem" }} />
      <p style={{ margin: "0 0 0.35rem", fontWeight: 700, color: "#374151", fontSize: "1rem" }}>{title || "No data found"}</p>
      <p style={{ margin: 0, color: "#9ca3af", fontSize: "0.83rem" }}>{description || "Nothing to display here yet."}</p>
    </div>
  );
}

export const GREEN = ACCENT;
