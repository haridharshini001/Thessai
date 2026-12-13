import { Link, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/lib/ThemeProvider";
import {
  Sun, Moon, Route, Leaf, Compass, MapPin, Menu, X,
  Briefcase, Bell, BarChart2, PlusCircle, BookOpen, Users, Radio
} from "lucide-react";
import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";

const USER_NAV_ITEMS = [
  { to: "/", label: "Home", icon: Compass },
  { to: "/routes", label: "Routes", icon: Route },
  { to: "/trips", label: "Trips", icon: Briefcase },
  { to: "/destinations", label: "Destinations", icon: MapPin },
  { to: "/carbon", label: "Carbon", icon: Leaf },
  { to: "/notifications", label: "Notifications", icon: Bell },
];

const ADMIN_NAV_ITEMS = [
  { to: "/admin/dashboard", label: "Dashboard", icon: BarChart2 },
  { to: "/admin/trips", label: "Trips", icon: Briefcase },
  { to: "/admin/create-trip", label: "Create Trip", icon: PlusCircle },
  { to: "/admin/bookings", label: "Bookings", icon: BookOpen },
  { to: "/admin/passengers", label: "Passengers", icon: Users },
  { to: "/admin/broadcast", label: "Broadcast", icon: Radio },
  { to: "/notifications", label: "Notifications", icon: Bell },
];

export function Navbar() {
  const { theme, toggleTheme } = useTheme();
  const { currentUser } = useAuth();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  const isAdmin = currentUser && (
    currentUser.role === "admin" || currentUser.role === "superadmin"
  );
  const rawNavItems = isAdmin ? ADMIN_NAV_ITEMS : USER_NAV_ITEMS;

  const getNotificationsPath = () => {
    if (!currentUser) return "/notifications";
    const role = (currentUser.role || "").toLowerCase();
    if (role === "admin") return "/admin/notifications";
    if (role === "superadmin" || role === "super_admin") return "/super-admin/notifications";
    return "/notifications";
  };

  const navItems = rawNavItems.map((item) =>
    item.to === "/notifications" ? { ...item, to: getNotificationsPath() } : item
  );

  const isActive = (path) => {
    if (path === "/") return location.pathname === "/";
    return location.pathname === path || location.pathname.startsWith(`${path}/`);
  };

  return (
    <nav data-testid="navbar" className="fixed inset-x-0 top-0 z-50 px-3 sm:px-5">
      <div className="mx-auto mt-3 max-w-7xl">
        <div className="glass-nav rounded-[22px] px-2.5 sm:px-4">
          <div className="flex h-[68px] items-center justify-between">
            <Link to="/" data-testid="nav-logo" className="group flex shrink-0 items-center gap-2.5">
              <div className="relative flex h-10 w-10 items-center justify-center overflow-hidden rounded-[13px] bg-[#153825] shadow-[0_8px_22px_rgba(21,56,37,.22)]">
                <div className="absolute inset-0 bg-gradient-to-br from-[#6e9b76]/50 via-transparent to-[#c5a35d]/30" />
                <Route className="relative h-[19px] w-[19px] text-white" strokeWidth={2.2} />
              </div>
              <div className="leading-none">
                <span className="font-outfit text-[21px] font-semibold tracking-[-.02em] text-foreground">
                  Thees<span className="text-[#4f7d5a]">AI</span>
                </span>
                
              </div>
              {isAdmin && (
                <span className="hidden rounded-full border border-violet-200 bg-violet-50 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-violet-700 dark:border-violet-800 dark:bg-violet-950/40 dark:text-violet-300 sm:inline-flex">
                  Host
                </span>
              )}
            </Link>

            <div className="hidden items-center gap-1 rounded-full border border-black/[.035] bg-[#eee9dc]/80 p-1 shadow-inner dark:border-white/[.04] dark:bg-slate-800/80 md:flex">
              {navItems.map((item) => {
                const active = isActive(item.to);
                const Icon = item.icon;
                return (
                  <Link key={item.to} to={item.to}>
                    <Button
                      data-testid={`nav-${item.label.toLowerCase()}`}
                      variant="ghost"
                      size="sm"
                      className={`h-9 rounded-full px-3.5 text-[12.5px] font-semibold transition-all duration-200 ${
                        active
                          ? "bg-[#153825] text-white shadow-[0_5px_16px_rgba(21,56,37,.18)] hover:bg-[#153825] hover:text-white dark:bg-white dark:text-[#153825] dark:hover:bg-white dark:hover:text-[#153825]"
                          : "text-slate-600 hover:bg-white/80 hover:text-[#153825] dark:text-slate-300 dark:hover:bg-slate-700/70 dark:hover:text-white"
                      }`}
                    >
                      <Icon className="mr-1.5 h-4 w-4" strokeWidth={1.8} />
                      {item.label}
                    </Button>
                  </Link>
                );
              })}
            </div>

            <div className="flex items-center gap-1.5">
              <Button data-testid="theme-toggle" variant="ghost" size="icon" onClick={toggleTheme}
                aria-label="Toggle theme"
                className="h-9 w-9 rounded-full text-foreground hover:bg-black/5 dark:hover:bg-white/5">
                {theme === "dark" ? <Sun className="h-[18px] w-[18px]" strokeWidth={1.8} /> : <Moon className="h-[18px] w-[18px]" strokeWidth={1.8} />}
              </Button>

              {currentUser ? (
                <Link to="/profile" className="hidden sm:block">
                  <Button variant="ghost" className="max-w-[160px] rounded-full border border-transparent px-3 font-semibold text-foreground hover:border-black/5 hover:bg-white/60 dark:hover:bg-white/5" title="Your Dashboard">
                    <span className="truncate">{currentUser.displayName || currentUser.email.split("@")[0]}</span>
                  </Button>
                </Link>
              ) : (
                <Link to="/login" className="hidden sm:block">
                  <Button variant="ghost" className="rounded-full border border-[#153825] bg-[#153825] px-4 font-semibold text-white shadow-[0_7px_20px_rgba(21,56,37,.16)] hover:bg-[#1d4b31] hover:text-white" title="Login / Sign Up">
                    Login
                  </Button>
                </Link>
              )}

              <Button data-testid="mobile-menu-toggle" variant="ghost" size="icon"
                aria-label={menuOpen ? "Close navigation" : "Open navigation"}
                className="h-9 w-9 rounded-full text-foreground hover:bg-black/5 dark:hover:bg-white/5 md:hidden"
                onClick={() => setMenuOpen((open) => !open)}>
                {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </Button>
            </div>
          </div>

          <div className={`overflow-hidden transition-all duration-300 md:hidden ${menuOpen ? "max-h-[600px] pb-3 opacity-100" : "max-h-0 opacity-0"}`}>
            <div className="border-t border-slate-200/70 pt-3 dark:border-slate-700/70">
              <div className="grid gap-1.5">
                {navItems.map((item) => {
                  const active = isActive(item.to);
                  const Icon = item.icon;
                  return (
                    <Link key={item.to} to={item.to} onClick={() => setMenuOpen(false)}>
                      <Button variant="ghost"
                        className={`w-full justify-start rounded-xl px-4 py-5 ${
                          active ? "bg-[#153825] text-white hover:bg-[#153825] hover:text-white dark:bg-white dark:text-[#153825]" : "text-foreground"
                        }`}>
                        <Icon className="mr-3 h-5 w-5" strokeWidth={1.8} />
                        <span className="font-semibold text-sm">{item.label}</span>
                      </Button>
                    </Link>
                  );
                })}
                <Link to={currentUser ? "/profile" : "/login"} onClick={() => setMenuOpen(false)}>
                  <Button variant="ghost" className="w-full justify-start rounded-xl px-4 py-5 text-foreground">
                    <span className="font-semibold">
                      {currentUser ? (currentUser.displayName || currentUser.email.split("@")[0]) : "Login / Sign up"}
                    </span>
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
}

