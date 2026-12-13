import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { 
  ShieldAlert, ShieldCheck, Clock, MapPin, 
  MessageSquare, User, CheckCircle2, Phone 
} from "lucide-react";
import { organiserApi } from "@/services/organiserApi";
import { toast } from "sonner";

export default function EmergencyAlerts() {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [resolutionInput, setResolutionInput] = useState({});

  const fetchAlerts = async () => {
    try {
      const data = await organiserApi.getEmergencyAlerts();
      setAlerts(data);
      setLoading(false);
    } catch (err) {
      console.error(err);
      toast.error("Failed to fetch emergency alerts.");
    }
  };

  useEffect(() => {
    fetchAlerts();
    // Dynamically poll alert list for quick safety updates
    const interval = setInterval(fetchAlerts, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleResolveAlert = async (id) => {
    const notes = resolutionInput[id] || "Resolved by organiser coordinate response.";
    try {
      await organiserApi.resolveEmergency(id, notes);
      toast.success("Emergency alert resolved!");
      setResolutionInput(prev => ({ ...prev, [id]: "" }));
      fetchAlerts(); // Refresh states
    } catch (err) {
      toast.error("Failed to resolve alert.");
    }
  };

  const handleNotesChange = (id, text) => {
    setResolutionInput(prev => ({ ...prev, [id]: text }));
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[300px]">
        <div className="animate-spin rounded-full h-8 w-8 border-3 border-teal-500 border-t-transparent"></div>
      </div>
    );
  }

  const activeAlerts = alerts.filter(a => a.status === "Active");
  const resolvedAlerts = alerts.filter(a => a.status === "Resolved");

  return (
    <div className="space-y-8 text-left">
      
      {/* 1. ACTIVE EMERGENCIES (HIGH VISUAL PRIORITY) */}
      <div className="space-y-4">
        <h3 className="text-sm font-bold text-rose-600 uppercase tracking-wider flex items-center gap-1.5">
          <ShieldAlert className="h-4.5 w-4.5 animate-pulse" />
          <span>Active SOS Triggers ({activeAlerts.length})</span>
        </h3>

        {activeAlerts.length === 0 ? (
          <div className="bg-emerald-500/5 border border-emerald-500/20 rounded-[20px] p-8 text-center flex flex-col items-center justify-center">
            <CheckCircle2 className="h-10 w-10 text-emerald-500 mb-2" strokeWidth={1.5} />
            <p className="text-sm font-bold text-emerald-600">All Travellers Accounted For</p>
            <p className="text-xs text-[#17213D]/65 mt-1 font-medium">No active SOS alerts or safety hazards reported.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6">
            {activeAlerts.map((alert) => (
              <div 
                key={alert.id}
                className="bg-[#FFEDD5] border-2 border-orange-400 rounded-3xl p-6 shadow-md relative overflow-hidden flex flex-col lg:flex-row justify-between gap-6"
              >
                
                {/* Header Information */}
                <div className="space-y-3 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="bg-orange-650 text-white text-[9px] font-extrabold px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                      Sos Active
                    </span>
                    <span className="text-xs text-orange-950 font-bold flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-orange-650" />
                      <span>{alert.time}</span>
                    </span>
                  </div>

                  <h4 className="font-outfit font-extrabold text-lg text-[#17213D]">
                    {alert.travellerName} is requesting immediate help
                  </h4>

                  <p className="text-xs text-orange-950 leading-relaxed max-w-3xl font-medium">
                    {alert.description}
                  </p>

                  <div className="flex flex-wrap gap-4 text-xs font-bold text-orange-900/90 pt-1">
                    <span className="flex items-center gap-1.5"><MapPin className="h-4 w-4 text-orange-650" /> Location: {alert.location}</span>
                    <span className="flex items-center gap-1.5"><Phone className="h-4 w-4 text-orange-650" /> Phone: {alert.contact}</span>
                  </div>
                </div>

                {/* Resolution panel with clean background contrast */}
                <div className="lg:w-80 flex flex-col justify-between gap-4 bg-white/90 p-4.5 rounded-2xl border border-orange-200/50 shadow-sm">
                  <div className="space-y-1.5 text-left">
                    <label className="text-[10px] font-bold text-orange-950 uppercase tracking-wider block">
                      Resolution Log Notes
                    </label>
                    <input
                      type="text"
                      placeholder="Add event resolution log details..."
                      value={resolutionInput[alert.id] || ""}
                      onChange={(e) => handleNotesChange(alert.id, e.target.value)}
                      className="w-full bg-blue-50/50 border border-blue-200/20 focus:border-[#2563EB]/40 rounded-xl py-2 px-3 text-xs text-[#17213D] placeholder-[#17213D]/45 focus:outline-none transition-all shadow-sm font-medium"
                    />
                  </div>

                  <div className="flex gap-2.5">
                    <Link
                      to="/organiser/chat"
                      state={{ selectedThreadId: `thread_${alert.travellerId}` }}
                      className="flex-1 flex items-center justify-center gap-1.5 bg-[#17213D] hover:bg-[#2563EB] text-white font-bold text-xs py-2.5 rounded-xl transition-all"
                    >
                      <MessageSquare className="h-4 w-4 text-white" />
                      <span>Chat</span>
                    </Link>
                    <button
                      onClick={() => handleResolveAlert(alert.id)}
                      className="flex-1 bg-orange-650 hover:bg-orange-700 text-white font-bold text-xs py-2.5 rounded-xl shadow-md shadow-orange-650/20 active:scale-[0.98] transition-transform duration-100 border-none"
                    >
                      Resolve SOS
                    </button>
                  </div>
                </div>

              </div>
            ))}
          </div>
        )}
      </div>

      {/* 2. RESOLVED EMERGENCIES */}
      <div className="space-y-4 pt-4 border-t border-blue-200/10">
        <h3 className="text-sm font-bold text-[#17213D]/65 uppercase tracking-wider flex items-center gap-1.5">
          <ShieldCheck className="h-4.5 w-4.5 text-emerald-600" />
          <span>Incident Resolution History ({resolvedAlerts.length})</span>
        </h3>

        <div className="grid grid-cols-1 gap-4 text-left">
          {resolvedAlerts.map((alert) => (
            <div 
              key={alert.id}
              className="bg-card border border-blue-200/20 p-5 rounded-[20px] shadow-sm flex flex-col md:flex-row md:items-start justify-between gap-4 opacity-[0.9] hover:opacity-100 transition-opacity"
            >
              <div className="space-y-2 flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="bg-emerald-500/10 text-emerald-600 text-[9px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
                    Resolved
                  </span>
                  <span className="text-[10px] text-[#17213D]/60">
                    {alert.time}
                  </span>
                </div>

                <h4 className="font-outfit font-bold text-sm text-[#17213D]">
                  SOS: {alert.travellerName}
                </h4>

                <p className="text-xs text-[#17213D]/70 italic">
                  Report: "{alert.description}"
                </p>

                {alert.resolutionNotes && (
                  <div className="text-xs text-[#17213D]/80 bg-blue-50/50 p-3 rounded-xl border border-blue-200/10">
                    <strong className="text-[10px] uppercase text-[#7C3AED] block font-bold tracking-wider mb-1">Resolution Actions Taken</strong>
                    <span>{alert.resolutionNotes}</span>
                  </div>
                )}
              </div>

              <div className="flex flex-col text-xs text-[#17213D]/60 md:text-right gap-1 self-start">
                <span className="flex items-center gap-1 md:justify-end"><MapPin className="h-3.5 w-3.5 text-[#17213D]/50" /> {alert.location}</span>
                <span className="flex items-center gap-1 md:justify-end"><User className="h-3.5 w-3.5 text-[#17213D]/50" /> ID: {alert.travellerId}</span>
              </div>
            </div>
          ))}

          {resolvedAlerts.length === 0 && (
            <div className="text-center py-6 text-[#17213D]/55 text-xs">
              No resolved incident records found.
            </div>
          )}
        </div>
      </div>

    </div>
  );
}
