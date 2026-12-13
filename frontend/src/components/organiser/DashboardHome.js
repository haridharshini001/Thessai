import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { 
  Users as UsersIcon, Calendar, MessageSquare, AlertOctagon, 
  ArrowRight, ShieldAlert, CheckCircle, Clock, MapPin, Send 
} from "lucide-react";
import { organiserApi } from "@/services/organiserApi";
import { toast } from "sonner";

export default function DashboardHome() {
  const [travellers, setTravellers] = useState([]);
  const [schedule, setSchedule] = useState([]);
  const [chatThreads, setChatThreads] = useState([]);
  const [emergencies, setEmergencies] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    try {
      const [u, s, c, e] = await Promise.all([
        organiserApi.getUsers(),
        organiserApi.getSchedule(),
        organiserApi.getChatThreads(),
        organiserApi.getEmergencyAlerts()
      ]);
      setTravellers(u);
      setSchedule(s);
      setChatThreads(c);
      setEmergencies(e);
      setLoading(false);
    } catch (err) {
      console.error(err);
      toast.error("Failed to load dashboard data.");
    }
  };

  useEffect(() => {
    fetchData();
    // Auto-polling for real-time safety updates
    const interval = setInterval(fetchData, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleResolveEmergency = async (id) => {
    try {
      await organiserApi.resolveEmergency(id, "Resolved from Dashboard quick banner.");
      toast.success("Emergency status resolved successfully!");
      fetchData(); // Refresh UI
    } catch (err) {
      toast.error("Could not resolve alert.");
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-10 w-10 border-4 border-teal-500 border-t-transparent"></div>
      </div>
    );
  }

  // Summary Metrics
  const activeEmergencies = emergencies.filter(e => e.status === "Active");
  const unreadChatsCount = chatThreads.reduce((sum, t) => sum + t.unreadCount, 0);

  const stats = [
    { label: "Total Travellers", value: travellers.length, icon: UsersIcon, color: "text-[#2563EB]", bg: "bg-[#2563EB]/10" },
    { label: "Today's Schedule", value: schedule.length, icon: Calendar, color: "text-[#7C3AED]", bg: "bg-[#7C3AED]/10" },
    { label: "Unread Chats", value: unreadChatsCount, icon: MessageSquare, color: "text-[#2563EB]", bg: "bg-[#2563EB]/10" },
    { label: "Active Emergencies", value: activeEmergencies.length, icon: AlertOctagon, color: "text-rose-600", bg: "bg-rose-500/10", urgent: activeEmergencies.length > 0 }
  ];

  return (
    <div className="space-y-6">
      
      {/* 1. CRITICAL ACTIVE EMERGENCY ALERT SECTION (VISUALLY IMPOSSIBLE TO OVERLOOK) */}
      {activeEmergencies.length > 0 && (
        <div className="relative overflow-hidden bg-[#FFEDD5] border-2 border-orange-400 rounded-[20px] p-6 shadow-lg shadow-orange-950/5 animate-pulse text-left">
          <div className="absolute top-0 right-0 p-8 opacity-10">
            <AlertOctagon className="h-44 w-44 text-orange-600" />
          </div>

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
            <div className="flex gap-4">
              <div className="p-3 bg-orange-500 text-white rounded-2xl h-fit shadow-md shadow-orange-500/20">
                <ShieldAlert className="h-7 w-7" />
              </div>
              <div className="space-y-1">
                <span className="inline-block bg-orange-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
                  Critical Warning Alert
                </span>
                <h2 className="text-xl font-bold text-[#17213D] tracking-tight mt-1">
                  Active Emergency: {activeEmergencies[0].travellerName} is requesting assistance!
                </h2>
                <p className="text-orange-950 text-sm max-w-3xl leading-relaxed mt-1 font-medium">
                  {activeEmergencies[0].description}
                </p>
                <div className="flex flex-wrap gap-4 text-xs text-orange-900/80 mt-2 font-semibold">
                  <span className="flex items-center gap-1.5"><Clock className="h-4 w-4 text-orange-650" /> {activeEmergencies[0].time}</span>
                  <span className="flex items-center gap-1.5"><MapPin className="h-4 w-4 text-orange-650" /> {activeEmergencies[0].location}</span>
                </div>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="flex flex-wrap items-center gap-3">
              <Link 
                to="/organiser/chat" 
                state={{ selectedThreadId: `thread_${activeEmergencies[0].travellerId}` }}
                className="flex items-center gap-2 bg-[#17213D] hover:bg-[#2563EB] border border-[#17213D] text-white font-bold text-xs px-5 py-3 rounded-xl transition-all shadow-md"
              >
                <MessageSquare className="h-4 w-4 text-white" />
                <span>Contact Traveller</span>
              </Link>
              <button 
                onClick={() => handleResolveEmergency(activeEmergencies[0].id)}
                className="bg-orange-600 hover:bg-orange-700 text-white font-bold text-xs px-5 py-3 rounded-xl shadow-md shadow-orange-600/25 transition-all"
              >
                Resolve Incident
              </button>
              <Link
                to="/organiser/emergency"
                className="text-xs text-orange-900 hover:text-orange-950 font-bold flex items-center gap-1"
              >
                <span>View All Details</span>
                <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* 2. STATS OVERVIEW CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, i) => {
          const Icon = stat.icon;
          return (
            <div 
              key={i} 
              className={`bg-card border border-blue-200/30 p-6 rounded-[20px] shadow-sm transition-all duration-300 hover:shadow-md hover:scale-[1.02] flex items-center justify-between ${
                stat.urgent ? "border-rose-500/50 bg-rose-500/[0.02]" : ""
              }`}
            >
              <div className="space-y-1 text-left">
                <span className="text-xs font-semibold text-[#17213D]/60 uppercase tracking-wider block">
                  {stat.label}
                </span>
                <span className="text-3xl font-outfit font-extrabold text-[#17213D]">
                  {stat.value}
                </span>
              </div>
              <div className={`p-4 rounded-xl ${stat.bg} ${stat.color}`}>
                <Icon className="h-6 w-6" strokeWidth={2} />
              </div>
            </div>
          );
        })}
      </div>

      {/* 3. TODAY'S TIMELINE PREVIEW & RECENT TRAVELLERS */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left 2 Cols: Today's Schedule Timeline Preview */}
        <div className="bg-card border border-blue-200/20 rounded-[20px] p-6 shadow-sm flex flex-col justify-between lg:col-span-2 text-left">
          <div>
            <div className="flex items-center justify-between pb-5 border-b border-blue-200/10">
              <div className="flex items-center gap-2">
                <Calendar className="h-5 w-5 text-accent" />
                <h3 className="font-outfit font-bold text-lg text-[#17213D]">Today's Schedule Preview</h3>
              </div>
              <Link 
                to="/organiser/schedule" 
                className="text-xs font-bold text-accent hover:text-accent/80 flex items-center gap-1 transition-colors"
              >
                <span>Full Timeline</span>
                <ArrowRight className="h-4.5 w-4.5" />
              </Link>
            </div>

            {/* Vertically Aligned Chronological Preview */}
            <div className="mt-6 space-y-6 relative pl-6 before:absolute before:left-[11px] before:top-2 before:bottom-2 before:w-[2px] before:bg-blue-200/40">
              {schedule.slice(0, 4).map((item, index) => (
                <div key={item.id} className="relative group">
                  {/* Timeline Dot Indicator */}
                  <span className="absolute -left-[20px] top-1.5 h-3.5 w-3.5 rounded-full border-2 border-card bg-[#2563EB] shadow-sm transition-transform duration-200 group-hover:scale-125 z-10" />

                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-0.5">
                      <span className="text-xs font-bold text-[#2563EB] bg-[#2563EB]/10 px-2 py-0.5 rounded-full">
                        {item.time}
                      </span>
                      <h4 className="text-sm font-bold text-[#17213D] mt-1">
                        {item.activity}
                      </h4>
                      <p className="text-xs text-[#17213D]/60 flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-[#17213D]/50" />
                        <span>{item.location}</span>
                      </p>
                    </div>
                  </div>
                </div>
              ))}
              
              {schedule.length === 0 && (
                <div className="text-center py-8 text-[#17213D]/50">
                  No activities scheduled for today.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right 1 Col: Recent Travellers List */}
        <div className="bg-card border border-blue-200/20 rounded-[20px] p-6 shadow-sm flex flex-col justify-between text-left">
          <div>
            <div className="flex items-center justify-between pb-5 border-b border-blue-200/10">
              <div className="flex items-center gap-2">
                <UsersIcon className="h-5 w-5 text-accent" />
                <h3 className="font-outfit font-bold text-lg text-[#17213D]">Recent Travellers</h3>
              </div>
              <Link 
                to="/organiser/users" 
                className="text-xs font-bold text-accent hover:text-accent/80 flex items-center gap-1 transition-colors"
              >
                <span>Manage</span>
                <ArrowRight className="h-4.5 w-4.5" />
              </Link>
            </div>

            {/* List entries */}
            <div className="mt-5 space-y-4">
              {travellers.slice(0, 5).map((user) => (
                <div key={user.id} className="flex items-center justify-between px-3 py-2.5 rounded-xl hover:bg-blue-50/50 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="h-9 w-9 rounded-full bg-blue-100/50 flex items-center justify-center font-bold text-[#17213D] text-xs">
                      {user.name.split(" ").map(n => n[0]).join("")}
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-[#17213D]">{user.name}</h4>
                      <p className="text-[10px] text-[#17213D]/65 mt-0.5">Age: {user.age}</p>
                    </div>
                  </div>
                  
                  {/* Status pills */}
                  <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${
                    user.status === "Emergency" 
                      ? "text-rose-500 bg-rose-500/10 animate-pulse" 
                      : user.status === "Delayed"
                        ? "text-orange-600 bg-orange-500/10"
                        : "text-emerald-600 bg-emerald-500/10"
                  }`}>
                    {user.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}