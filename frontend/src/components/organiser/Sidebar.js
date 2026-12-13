import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { 
  LayoutDashboard, Users, Calendar, MessageSquare, 
  AlertTriangle, Settings, LogOut, Compass, X 
} from "lucide-react";

export default function Sidebar({ activePage, onClose }) {
  const navigate = useNavigate();

  const menuItems = [
    { id: "dashboard", label: "Dashboard", path: "/organiser/dashboard", icon: LayoutDashboard },
    { id: "users", label: "Users", path: "/organiser/users", icon: Users },
    { id: "schedule", label: "Travel Schedule", path: "/organiser/schedule", icon: Calendar },
    { id: "chat", label: "Chat 360°", path: "/organiser/chat", icon: MessageSquare },
    { id: "emergency", label: "Emergency", path: "/organiser/emergency", icon: AlertTriangle },
    { id: "settings", label: "Settings", path: "/organiser/settings", icon: Settings }
  ];

  const handleLogout = () => {
    // Clear mock session
    localStorage.removeItem("theesai_organiser_logged_in");
    navigate("/organiserlogin");
  };

  return (
    <div className="flex flex-col h-full bg-card text-[#17213D] w-64 border-r border-blue-200/30">
      {/* Brand Logo Header */}
      <div className="flex items-center justify-between px-6 py-5 border-b border-blue-200/20">
        <Link to="/organiser/dashboard" className="flex items-center gap-2" onClick={onClose}>
          <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-[#2563EB] to-[#7C3AED] flex items-center justify-center shadow-md shadow-[#2563EB]/15">
            <Compass className="h-5 w-5 text-white" strokeWidth={2} />
          </div>
          <div className="flex flex-col">
            <span className="font-outfit font-extrabold text-lg tracking-tight text-[#17213D] leading-tight">
              Thees<span className="text-accent">AI</span>
            </span>
            <span className="text-[10px] text-accent font-semibold tracking-wider uppercase font-dm-sans">
              Organiser
            </span>
          </div>
        </Link>

        {/* Mobile close button */}
        {onClose && (
          <button 
            onClick={onClose} 
            className="md:hidden p-1.5 rounded-lg text-[#17213D]/60 hover:text-[#17213D] hover:bg-blue-100/50 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Navigation List */}
      <nav className="flex-1 px-4 py-6 space-y-1 overflow-y-auto">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;

          return (
            <Link
              key={item.id}
              to={item.path}
              onClick={onClose}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-200 ${
                isActive
                  ? "bg-[#7C3AED]/10 text-[#7C3AED] border-l-4 border-[#7C3AED] pl-3 shadow-inner"
                  : "text-[#17213D]/70 hover:text-[#17213D] hover:bg-blue-100/40"
              }`}
            >
              <Icon className={`h-5 w-5 ${isActive ? "text-[#7C3AED]" : "text-[#17213D]/60 group-hover:text-[#17213D]"}`} strokeWidth={1.8} />
              <span>{item.label}</span>
              
              {/* Highlight badge for Emergency alert count */}
              {item.id === "emergency" && (
                <span className="ml-auto inline-flex items-center justify-center px-2 py-0.5 text-xs font-bold leading-none text-white bg-rose-500 rounded-full animate-pulse">
                  !
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Bottom Profile / Logout section */}
      <div className="p-4 border-t border-blue-200/20">
        <div className="flex items-center gap-3 px-3 py-3 rounded-xl bg-blue-100/30 mb-3">
          <div className="h-9 w-9 rounded-full bg-gradient-to-tr from-[#2563EB] to-[#7C3AED] flex items-center justify-center text-white font-bold font-outfit shadow-sm">
            JD
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-xs font-bold text-[#17213D] truncate">John Doe</span>
            <span className="text-[10px] text-[#17213D]/60 truncate font-medium">Chief Coordinator</span>
          </div>
        </div>

        <button
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-white hover:bg-rose-50 hover:text-rose-600 text-[#17213D]/80 border border-blue-200/40 hover:border-rose-200 transition-all duration-200"
        >
          <LogOut className="h-4 w-4" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );
}
