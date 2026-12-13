import React, { useState, useEffect } from "react";
import { Search, Filter, Eye, ChevronRight, MessageSquare, AlertCircle } from "lucide-react";
import { organiserApi } from "@/services/organiserApi";
import UserDetailDialog from "./UserDetailDialog";
import { toast } from "sonner";

export default function UserList() {
  const [travellers, setTravellers] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [selectedUser, setSelectedUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchUsers = async () => {
    try {
      const data = await organiserApi.getUsers();
      setTravellers(data);
      setLoading(false);
    } catch (err) {
      console.error(err);
      toast.error("Failed to load users list.");
    }
  };

  useEffect(() => {
    fetchUsers();
    // Auto-polling updates
    const interval = setInterval(fetchUsers, 5000);
    return () => clearInterval(interval);
  }, []);

  // Filter & Search Logic
  const filteredUsers = travellers.filter((user) => {
    const matchesSearch = user.name.toLowerCase().includes(search.toLowerCase()) || 
                          user.destination.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === "All" || user.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[300px]">
        <div className="animate-spin rounded-full h-8 w-8 border-3 border-teal-500 border-t-transparent"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      
      {/* Search and Filters panel */}
      <div className="bg-card border border-blue-200/20 p-5 rounded-[20px] shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        
        {/* Search */}
        <div className="relative flex-1 max-w-md">
          <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-[#17213D]/50">
            <Search className="h-4.5 w-4.5" />
          </span>
          <input
            type="text"
            placeholder="Search travellers by name or destination..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-blue-50/50 border border-blue-200/20 focus:border-[#2563EB]/40 rounded-xl py-2.5 pl-10 pr-4 text-sm text-[#17213D] focus:outline-none transition-all placeholder-[#17213D]/45 font-medium"
          />
        </div>

        {/* Filter Selection */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#17213D]/60 uppercase tracking-wider">
            <Filter className="h-4 w-4 text-[#17213D]/60" />
            <span>Status:</span>
          </div>
          <div className="flex bg-blue-50/50 border border-blue-200/20 rounded-xl p-1">
            {["All", "On Schedule", "Delayed", "Emergency"].map((status) => (
              <button
                key={status}
                onClick={() => setStatusFilter(status)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  statusFilter === status
                    ? "bg-[#7C3AED] text-white shadow-sm font-extrabold"
                    : "text-[#17213D]/70 hover:text-[#17213D]"
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        </div>

      </div>

      {/* Travellers List Container */}
      <div className="bg-card border border-blue-200/20 rounded-[20px] overflow-hidden shadow-sm">
        
        {/* DESKTOP TABLE VIEW */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-blue-50/40 border-b border-blue-200/10">
                <th className="px-6 py-4 text-xs font-bold text-[#17213D]/70 uppercase tracking-wider">Traveller</th>
                <th className="px-6 py-4 text-xs font-bold text-[#17213D]/70 uppercase tracking-wider">Age</th>
                <th className="px-6 py-4 text-xs font-bold text-[#17213D]/70 uppercase tracking-wider">Destination</th>
                <th className="px-6 py-4 text-xs font-bold text-[#17213D]/70 uppercase tracking-wider">Status</th>
                <th className="px-6 py-4 text-xs font-bold text-[#17213D]/70 uppercase tracking-wider text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-blue-200/10">
              {filteredUsers.map((user) => (
                <tr 
                  key={user.id} 
                  className="hover:bg-blue-100/20 transition-colors cursor-pointer group"
                  onClick={() => setSelectedUser(user)}
                >
                  <td className="px-6 py-4 flex items-center gap-3">
                    <div className="h-9 w-9 rounded-full bg-blue-100/50 text-[#17213D] border border-blue-200/20 flex items-center justify-center font-bold text-xs animate-in zoom-in-95">
                      {user.name.split(" ").map(n => n[0]).join("")}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-[#17213D] group-hover:text-accent transition-colors">
                        {user.name}
                      </p>
                      <p className="text-[10px] text-[#17213D]/65 font-semibold">{user.contact}</p>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-[#17213D]/80">{user.age}</td>
                  <td className="px-6 py-4 text-sm text-[#17213D]/80 font-semibold">{user.destination}</td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-0.8 rounded-full ${
                      user.status === "Emergency"
                        ? "text-rose-500 bg-rose-500/10 animate-pulse"
                        : user.status === "Delayed"
                          ? "text-orange-600 bg-orange-500/10"
                          : "text-emerald-600 bg-emerald-500/10"
                    }`}>
                      {user.status === "Emergency" && <AlertCircle className="h-3.5 w-3.5" />}
                      <span>{user.status}</span>
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right" onClick={(e) => e.stopPropagation()}>
                    <button
                      onClick={() => setSelectedUser(user)}
                      className="p-2 rounded-xl bg-white/50 border border-blue-200/20 hover:bg-blue-100/40 text-[#17213D]/70 hover:text-[#17213D] transition-all inline-flex items-center gap-1.5 font-bold text-xs"
                    >
                      <Eye className="h-4.5 w-4.5" />
                      <span>Details</span>
                    </button>
                  </td>
                </tr>
              ))}

              {filteredUsers.length === 0 && (
                <tr>
                  <td colSpan="5" className="px-6 py-12 text-center text-[#17213D]/50">
                    No matching travellers found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* MOBILE CARDS VIEW */}
        <div className="block md:hidden divide-y divide-blue-200/10">
          {filteredUsers.map((user) => (
            <div 
              key={user.id} 
              className="p-5 hover:bg-blue-100/10 transition-colors flex flex-col gap-3.5 cursor-pointer"
              onClick={() => setSelectedUser(user)}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-xl bg-blue-100/50 text-[#17213D] border border-blue-200/20 flex items-center justify-center font-bold text-xs font-outfit">
                    {user.name.split(" ").map(n => n[0]).join("")}
                  </div>
                  <div className="text-left">
                    <h4 className="text-sm font-bold text-[#17213D]">{user.name}</h4>
                    <p className="text-[10px] text-[#17213D]/65 mt-0.5">Age: {user.age} • {user.contact}</p>
                  </div>
                </div>
                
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

              <div className="flex items-center justify-between text-xs text-[#17213D]/70 pt-2 border-t border-blue-200/10">
                <span>Destination: <strong className="text-[#17213D]">{user.destination}</strong></span>
                
                <button 
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedUser(user);
                  }}
                  className="text-accent font-bold flex items-center gap-0.5"
                >
                  <span>Details</span>
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}

          {filteredUsers.length === 0 && (
            <div className="p-8 text-center text-[#17213D]/50">
              No matching travellers found.
            </div>
          )}
        </div>

      </div>

      {/* Details Dialog overlay */}
      {selectedUser && (
        <UserDetailDialog
          user={selectedUser}
          onClose={() => setSelectedUser(null)}
        />
      )}

    </div>
  );
}
