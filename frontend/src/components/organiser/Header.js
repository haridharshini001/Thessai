import React, { useState, useEffect } from "react";
import { 
  Bell, Search, Menu, User, ShieldAlert, CheckCircle 
} from "lucide-react";
import { organiserApi } from "@/services/organiserApi";

export default function Header({ title, onMenuToggle, activeAlertsCount }) {
  const [showNotifications, setShowNotifications] = useState(false);
  const [alerts, setAlerts] = useState([]);

  useEffect(() => {
    // Fetch emergencies list for notifications
    const fetchAlerts = async () => {
      try {
        const data = await organiserApi.getEmergencyAlerts();
        setAlerts(data);
      } catch (err) {
        console.error(err);
      }
    };
    fetchAlerts();

    // Set listener to update if dashboard states change (simple poll/refresh logic)
    const interval = setInterval(fetchAlerts, 5000);
    return () => clearInterval(interval);
  }, []);

  const activeAlerts = alerts.filter(a => a.status === "Active");
  const notificationCount = activeAlerts.length;

  return (
    <header className="sticky top-0 z-40 bg-card/95 backdrop-blur-md border-b border-blue-200/30 px-6 py-4 flex items-center justify-between shadow-sm transition-colors duration-300">
      
      {/* Left section: Hamburger (mobile) + Title */}
      <div className="flex items-center gap-4">
        <button
          onClick={onMenuToggle}
          className="md:hidden p-2 rounded-lg text-[#17213D]/70 hover:text-[#17213D] hover:bg-blue-100/40 transition-colors"
        >
          <Menu className="h-5 w-5" />
        </button>
        
        <div>
          <h1 className="font-outfit font-bold text-xl text-[#17213D] leading-tight">
            {title}
          </h1>
          <div className="text-xs text-[#17213D]/60 flex items-center gap-1.5 mt-0.5 font-dm-sans font-medium">
            <span>TheesAI Portal</span>
            <span>•</span>
            <span>Organiser Dashboard</span>
          </div>
        </div>
      </div>

      {/* Right section: Search + Notifications + Profile */}
      <div className="flex items-center gap-4">
        
        {/* Search Input Bar (Desktop) */}
        <div className="hidden lg:flex items-center gap-2 bg-blue-50/50 border border-blue-200/20 rounded-xl px-3 py-1.5 w-64 focus-within:border-[#2563EB]/40 transition-all">
          <Search className="h-4 w-4 text-[#17213D]/50" />
          <input
            type="text"
            placeholder="Search travellers, alerts..."
            className="bg-transparent border-none text-xs text-[#17213D] focus:outline-none w-full placeholder-[#17213D]/40"
          />
        </div>

        {/* Notifications Bell Dropdown */}
        <div className="relative">
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="p-2.5 rounded-xl border border-blue-200/30 text-[#17213D]/60 hover:text-[#17213D] hover:bg-blue-100/40 transition-all relative"
          >
            <Bell className="h-5 w-5" />
            {notificationCount > 0 && (
              <span className="absolute top-1.5 right-1.5 h-4 w-4 bg-rose-500 border-2 border-card rounded-full flex items-center justify-center text-[8px] font-bold text-white leading-none">
                {notificationCount}
              </span>
            )}
          </button>

          {/* Notifications Dropdown Panel */}
          {showNotifications && (
            <div className="absolute right-0 mt-3 w-80 bg-card border border-blue-200/40 rounded-2xl shadow-2xl z-50 py-2 animate-scale-in">
              <div className="px-4 py-3 border-b border-blue-200/20 flex items-center justify-between">
                <span className="text-xs font-bold text-[#17213D]">Emergency Alerts</span>
                <span className="text-[10px] text-accent font-bold bg-[#7C3AED]/10 px-2 py-0.5 rounded-full">
                  {notificationCount} Active
                </span>
              </div>

              <div className="max-h-64 overflow-y-auto">
                {activeAlerts.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-6 px-4 text-center">
                    <CheckCircle className="h-8 w-8 text-emerald-500 mb-2" strokeWidth={1.5} />
                    <p className="text-xs font-semibold text-[#17213D]">All Travellers Safe</p>
                    <p className="text-[10px] text-[#17213D]/50 mt-0.5">No active emergencies detected</p>
                  </div>
                ) : (
                  activeAlerts.map((alert) => (
                    <div 
                      key={alert.id} 
                      className="px-4 py-3 border-b border-blue-200/10 hover:bg-blue-100/20 transition-colors flex gap-3 text-left"
                    >
                      <div className="p-2 bg-rose-500/10 text-rose-500 rounded-xl h-fit">
                        <ShieldAlert className="h-4 w-4 animate-bounce" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="text-xs font-bold text-[#17213D] truncate">
                            {alert.travellerName}
                          </p>
                          <span className="text-[9px] text-rose-500 font-bold bg-rose-500/15 px-1.5 py-0.2 rounded-full uppercase">
                            SOS
                          </span>
                        </div>
                        <p className="text-[10px] text-[#17213D]/70 line-clamp-2 mt-0.5 leading-relaxed">
                          {alert.description}
                        </p>
                        <span className="text-[9px] text-[#17213D]/50 mt-1 block">
                          {alert.time} • {alert.location}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="px-4 py-2 border-t border-blue-200/20 text-center">
                <a 
                  href="/organiser/emergency" 
                  onClick={() => setShowNotifications(false)}
                  className="text-[10px] text-accent hover:text-accent/80 font-bold"
                >
                  View All Incidents
                </a>
              </div>
            </div>
          )}
        </div>

        {/* Organizer Header Avatar Profile */}
        <div className="flex items-center gap-3 pl-3 border-l border-blue-200/30">
          <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-[#2563EB] to-[#7C3AED] flex items-center justify-center text-white font-bold shadow-md shadow-[#2563EB]/15">
            <User className="h-4 w-4" />
          </div>
          <div className="hidden sm:flex flex-col text-left">
            <span className="text-xs font-bold text-[#17213D]">John Doe</span>
            <span className="text-[9px] text-[#17213D]/60 uppercase tracking-wider font-semibold">Organizer</span>
          </div>
        </div>

      </div>
    </header>
  );
}