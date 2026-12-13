import React, { useState } from "react";
import { User, Bell, Shield, Smartphone, Mail, Volume2, Save } from "lucide-react";
import { toast } from "sonner";

export default function Settings() {
  const [profileName, setProfileName] = useState("John Doe");
  const [profileEmail, setProfileEmail] = useState("john.doe@theesai.com");
  const [smsAlerts, setSmsAlerts] = useState(true);
  const [emailAlerts, setEmailAlerts] = useState(true);
  const [audioAlerts, setAudioAlerts] = useState(true);
  const [loading, setLoading] = useState(false);

  const handleSaveSettings = (e) => {
    e.preventDefault();
    setLoading(true);

    setTimeout(() => {
      setLoading(false);
      toast.success("Settings updated successfully!");
    }, 800);
  };

  return (
    <div className="bg-card border border-blue-200/20 rounded-3xl p-6 md:p-8 shadow-sm max-w-2xl text-left">
      
      <div className="pb-5 border-b border-blue-200/10 flex items-center gap-2.5">
        <User className="h-5 w-5 text-accent" />
        <div>
          <h3 className="font-outfit font-bold text-lg text-[#17213D]">Organiser Configuration</h3>
          <p className="text-[10px] text-[#17213D]/60 mt-0.5 font-medium">Manage portal credentials and emergency notification setups</p>
        </div>
      </div>

      <form onSubmit={handleSaveSettings} className="mt-6 space-y-6">
        
        {/* Profile Card Section */}
        <div className="space-y-4">
          <h4 className="text-xs font-bold text-[#17213D]/65 uppercase tracking-wider">
            Identity Profile
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-[#17213D]/65 uppercase tracking-wider block">Full Name</label>
              <input
                type="text"
                value={profileName}
                onChange={(e) => setProfileName(e.target.value)}
                className="w-full bg-blue-50/50 border border-blue-200/20 focus:border-[#2563EB]/40 rounded-xl py-2.5 px-4 text-xs text-[#17213D] focus:outline-none transition-all font-medium placeholder-[#17213D]/45"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-[#17213D]/65 uppercase tracking-wider block">Email Address</label>
              <input
                type="email"
                value={profileEmail}
                onChange={(e) => setProfileEmail(e.target.value)}
                className="w-full bg-blue-50/50 border border-blue-200/20 focus:border-[#2563EB]/40 rounded-xl py-2.5 px-4 text-xs text-[#17213D] focus:outline-none transition-all font-medium placeholder-[#17213D]/45"
              />
            </div>

          </div>
        </div>

        {/* SOS Alert Preferences */}
        <div className="space-y-4 pt-4 border-t border-blue-200/10">
          <h4 className="text-xs font-bold text-[#17213D]/65 uppercase tracking-wider flex items-center gap-1.5">
            <Bell className="h-4 w-4 text-accent" />
            <span>Emergency Alert Distribution</span>
          </h4>

          <div className="space-y-3.5">
            
            {/* Toggle SMS */}
            <div className="flex items-center justify-between p-3.5 rounded-2xl bg-blue-50/20 border border-blue-200/10">
              <div className="flex gap-3">
                <Smartphone className="h-5 w-5 text-[#17213D]/50 mt-0.5" />
                <div>
                  <p className="text-xs font-bold text-[#17213D]">SMS SOS Alerts</p>
                  <p className="text-[10px] text-[#17213D]/65 mt-0.5 font-medium">Send urgent text messages immediately when a traveller triggers SOS.</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSmsAlerts(!smsAlerts)}
                className={`h-6 w-11 rounded-full p-1 transition-colors duration-200 focus:outline-none ${
                  smsAlerts ? "bg-[#7C3AED]" : "bg-blue-200/40"
                }`}
              >
                <div className={`h-4 w-4 rounded-full bg-white shadow-md transform transition-transform duration-200 ${
                  smsAlerts ? "translate-x-5" : "translate-x-0"
                }`} />
              </button>
            </div>

            {/* Toggle Email */}
            <div className="flex items-center justify-between p-3.5 rounded-2xl bg-blue-50/20 border border-blue-200/10">
              <div className="flex gap-3">
                <Mail className="h-5 w-5 text-[#17213D]/50 mt-0.5" />
                <div>
                  <p className="text-xs font-bold text-[#17213D]">Email System Logs</p>
                  <p className="text-[10px] text-[#17213D]/65 mt-0.5 font-medium">Receive summary logs of daily routes and resolved incident profiles.</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEmailAlerts(!emailAlerts)}
                className={`h-6 w-11 rounded-full p-1 transition-colors duration-200 focus:outline-none ${
                  emailAlerts ? "bg-[#7C3AED]" : "bg-blue-200/40"
                }`}
              >
                <div className={`h-4 w-4 rounded-full bg-white shadow-md transform transition-transform duration-200 ${
                  emailAlerts ? "translate-x-5" : "translate-x-0"
                }`} />
              </button>
            </div>

            {/* Toggle Audio Alert */}
            <div className="flex items-center justify-between p-3.5 rounded-2xl bg-blue-50/20 border border-blue-200/10">
              <div className="flex gap-3">
                <Volume2 className="h-5 w-5 text-[#17213D]/50 mt-0.5" />
                <div>
                  <p className="text-xs font-bold text-[#17213D]">Audio SOS Siren</p>
                  <p className="text-[10px] text-[#17213D]/65 mt-0.5 font-medium">Sound an alarm trigger through the dashboard interface during active crises.</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAudioAlerts(!audioAlerts)}
                className={`h-6 w-11 rounded-full p-1 transition-colors duration-200 focus:outline-none ${
                  audioAlerts ? "bg-[#7C3AED]" : "bg-blue-200/40"
                }`}
              >
                <div className={`h-4 w-4 rounded-full bg-white shadow-md transform transition-transform duration-200 ${
                  audioAlerts ? "translate-x-5" : "translate-x-0"
                }`} />
              </button>
            </div>

          </div>
        </div>

        {/* Submit Save Button */}
        <div className="pt-5 border-t border-blue-200/10 flex justify-end">
          <button
            type="submit"
            disabled={loading}
            className="flex items-center gap-2 bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-bold text-xs px-5 py-3 rounded-xl shadow-md shadow-[#2563EB]/15 active:scale-[0.98] transition-all disabled:opacity-50 border-none"
          >
            {loading ? (
              <span className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
            ) : (
              <>
                <Save className="h-4 w-4" />
                <span>Save Configuration</span>
              </>
            )}
          </button>
        </div>

      </form>

    </div>
  );
}
