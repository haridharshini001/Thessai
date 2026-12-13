import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Sidebar from "./Sidebar";
import Header from "./Header";
import { organiserApi } from "@/services/organiserApi";

export default function OrganiserShell({ children, activePage, title }) {
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeAlertsCount, setActiveAlertsCount] = useState(0);

  useEffect(() => {
    // 1. Session authorization check
    const isLoggedIn = localStorage.getItem("theesai_organiser_logged_in");
    if (!isLoggedIn) {
      navigate("/organiserlogin");
    }

    // 2. Fetch alerts count for notifications badge
    const fetchAlerts = async () => {
      try {
        const alerts = await organiserApi.getEmergencyAlerts();
        const activeCount = alerts.filter(a => a.status === "Active").length;
        setActiveAlertsCount(activeCount);
      } catch (err) {
        console.error(err);
      }
    };
    fetchAlerts();

    // Check again every 5 seconds to sync dashboard changes
    const interval = setInterval(fetchAlerts, 5000);
    return () => clearInterval(interval);
  }, [navigate]);

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-background font-dm-sans transition-colors duration-300">
      
      {/* 1. Desktop Sidebar (Hidden on mobile) */}
      <div className="hidden md:block h-full flex-shrink-0">
        <Sidebar activePage={activePage} />
      </div>

      {/* 2. Mobile Sidebar Overlay Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden animate-fade-in">
          <div 
            className="fixed inset-0 bg-slate-900/65 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative flex flex-col w-64 max-w-xs h-full bg-[#EBF3FE] shadow-2xl animate-slide-right">
            <Sidebar activePage={activePage} onClose={() => setMobileMenuOpen(false)} />
          </div>
        </div>
      )}

      {/* 3. Main Dashboard Body Wrapper */}
      <div className="flex flex-col flex-1 h-full min-w-0 overflow-hidden">
        
        {/* Top Header */}
        <Header 
          title={title} 
          onMenuToggle={() => setMobileMenuOpen(true)} 
          activeAlertsCount={activeAlertsCount}
        />

        {/* Scrollable Content Workspace - FIXED HEIGHT PROPAGATION */}
        <main className="flex-1 overflow-y-auto bg-background/40 p-6 md:p-8 flex flex-col">
          <div className="flex-1 w-full max-w-7xl mx-auto flex flex-col space-y-6">
            {children}
          </div>
        </main>
        
      </div>
      
    </div>
  );
}