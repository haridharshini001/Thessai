import React from "react";
import { 
  X, User, Mail, Phone, MapPin, MessageSquare, AlertTriangle 
} from "lucide-react";
import { Link } from "react-router-dom";

export default function UserDetailDialog({ user, onClose }) {
  if (!user) return null;

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center animate-fade-in p-4">
      {/* Dark Backdrop */}
      <div 
        className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm" 
        onClick={onClose}
      />
      
      {/* FIXED: Forced dark navy modal box instead of white */}
      <div className="relative bg-card border border-blue-200/40 rounded-3xl w-full max-w-lg shadow-2xl p-6 md:p-8 animate-scale-in text-left">
        
        <button 
          onClick={onClose}
          className="absolute top-5 right-5 p-1.5 rounded-lg text-[#17213D]/60 hover:text-[#17213D] hover:bg-blue-100/50 transition-colors"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-4 pb-6 border-b border-blue-200/10">
          <div className="h-14 w-14 rounded-2xl bg-blue-100/50 text-[#17213D] border border-blue-200/20 flex items-center justify-center font-bold text-lg font-outfit">
            {user.name.split(" ").map(n => n[0]).join("")}
          </div>
          <div>
            <h3 className="font-outfit font-extrabold text-xl text-[#17213D] leading-tight">
              {user.name}
            </h3>
            <div className="flex items-center gap-2 mt-1.5">
              <span className="text-xs text-[#17213D]/65 font-medium">Age: {user.age}</span>
              <span className="text-blue-200">•</span>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                user.status === "Emergency"
                  ? "text-rose-500 bg-rose-500/10 animate-pulse"
                  : user.status === "Delayed"
                    ? "text-orange-600 bg-orange-500/10"
                    : "text-emerald-600 bg-emerald-500/10"
              }`}>
                {user.status}
              </span>
            </div>
          </div>
        </div>

        <div className="mt-6 space-y-4">
          <h4 className="text-xs font-bold text-[#17213D]/65 uppercase tracking-wider">
            Contact & Travel Details
          </h4>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex items-center gap-3 p-3 rounded-xl bg-blue-100/30 border border-blue-200/20">
              <Phone className="h-4.5 w-4.5 text-[#17213D]/50" />
              <div className="min-w-0">
                <p className="text-[10px] text-[#17213D]/60 uppercase font-semibold">Phone Number</p>
                <p className="text-xs font-bold text-[#17213D] truncate">{user.contact}</p>
              </div>
            </div>

            <div className="flex items-center gap-3 p-3 rounded-xl bg-blue-100/30 border border-blue-200/20">
              <Mail className="h-4.5 w-4.5 text-[#17213D]/50" />
              <div className="min-w-0">
                <p className="text-[10px] text-[#17213D]/60 uppercase font-semibold">Email Address</p>
                <p className="text-xs font-bold text-[#17213D] truncate">{user.email}</p>
              </div>
            </div>

            <div className="flex items-center gap-3 p-3 rounded-xl bg-blue-100/30 border border-blue-200/20 md:col-span-2">
              <MapPin className="h-4.5 w-4.5 text-[#17213D]/50" />
              <div className="min-w-0">
                <p className="text-[10px] text-[#17213D]/60 uppercase font-semibold">Primary Destination</p>
                <p className="text-xs font-bold text-[#17213D] truncate">
                  {user.destination} • Tokyo International Tour Package
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 p-4 rounded-xl bg-blue-50/50 border border-blue-200/20">
          <p className="text-[10px] text-[#17213D]/65 font-bold uppercase tracking-wider">System Event Feed</p>
          <div className="mt-3 space-y-2 text-xs text-left">
            <div className="flex items-center gap-2 text-[#17213D]">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              <span>Location shared at 05:42 PM (Accuracy 10m)</span>
            </div>
            <div className="flex items-center gap-2 text-[#17213D]">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" />
              <span>Connected to Tokyo Local Guide team channels</span>
            </div>
            {user.status === "Emergency" && (
              <div className="flex items-center gap-2 text-rose-600 font-semibold">
                <AlertTriangle className="h-3.5 w-3.5 animate-bounce" />
                <span>Active SOS trigger warning logged by traveller</span>
              </div>
            )}
          </div>
        </div>

        <div className="mt-6 flex justify-end gap-3">
          <button 
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl text-xs font-bold border border-blue-200/30 hover:bg-blue-100/35 text-[#17213D]/80 transition-all bg-white/40"
          >
            Cancel
          </button>
          
          <Link
            to="/organiser/chat"
            state={{ selectedThreadId: `thread_${user.id}` }}
            className="flex items-center gap-1.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-bold text-xs px-5 py-2.5 rounded-xl shadow-md shadow-[#2563EB]/15 transition-all"
          >
            <MessageSquare className="h-4 w-4" />
            <span>Open Conversations</span>
          </Link>
        </div>

      </div>
    </div>
  );
}