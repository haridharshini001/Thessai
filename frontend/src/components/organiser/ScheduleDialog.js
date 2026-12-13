import React, { useState, useEffect } from "react";
import { X, Clock, MapPin, ClipboardList, CalendarPlus } from "lucide-react";

export default function ScheduleDialog({ item, availableDays = ["Day 1", "Day 2"], onAddDay, onClose, onSave }) {
  const [day, setDay] = useState(item?.day || "Day 1");
  const [time, setTime] = useState("");
  const [activity, setActivity] = useState("");
  const [location, setLocation] = useState("");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (item) {
      setDay(item.day || "Day 1");
      setTime(item.time || "");
      setActivity(item.activity || "");
      setLocation(item.location || "");
      setNotes(item.notes || "");
    } else {
      // Set defaults for new schedule item
      setDay(availableDays[0] || "Day 1");
      setTime("12:00 PM");
      setActivity("");
      setLocation("");
      setNotes("");
    }
  }, [item, availableDays]);

  const handleDayChange = (val) => {
    if (val === "ADD_NEW_DAY") {
      // Calculate next sequential day
      const lastDay = availableDays[availableDays.length - 1] || "Day 2";
      const match = lastDay.match(/Day\s*(\d+)/i);
      const nextNum = match ? parseInt(match[1], 10) + 1 : availableDays.length + 1;
      const newDayName = `Day ${nextNum}`;
      
      if (onAddDay) {
        onAddDay(newDayName);
      }
      setDay(newDayName);
    } else {
      setDay(val);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!day || !time || !activity || !location) return;

    onSave({
      id: item?.id, // undefined for new items, matches create path
      day,
      time,
      activity,
      location,
      notes
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center animate-fade-in p-4">
      {/* Backdrop overlay */}
      <div 
        className="fixed inset-0 bg-slate-900/65 backdrop-blur-sm" 
        onClick={onClose}
      />
      
      {/* Dialog box card */}
      <div className="relative bg-card border border-blue-200/40 rounded-3xl w-full max-w-md shadow-2xl p-6 md:p-8 animate-scale-in text-left">
        
        {/* Dismiss trigger */}
        <button 
          onClick={onClose}
          className="absolute top-5 right-5 p-1.5 rounded-lg text-[#17213D]/60 hover:text-[#17213D] hover:bg-blue-100/50 transition-colors"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Dialog Header */}
        <div className="flex items-center gap-3 pb-4 border-b border-blue-200/10">
          <div className="p-2.5 bg-[#7C3AED]/10 text-accent rounded-xl">
            <CalendarPlus className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-outfit font-extrabold text-lg text-[#17213D]">
              {item ? "Edit Schedule Item" : "Add Schedule Item"}
            </h3>
            <p className="text-[10px] text-[#17213D]/65 mt-0.5">Define trip details chronologically</p>
          </div>
        </div>

        {/* Schedule Form */}
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          
          {/* Day Selector */}
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-[#17213D]/65 uppercase tracking-wider block">
              Trip Day
            </label>
            <select
              value={day}
              onChange={(e) => handleDayChange(e.target.value)}
              required
              className="w-full bg-blue-50/50 border border-blue-200/20 focus:border-[#2563EB]/40 rounded-xl py-2.5 px-4 text-xs text-[#17213D] focus:outline-none transition-all font-medium"
            >
              {availableDays.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
              <option disabled>────────</option>
              <option value="ADD_NEW_DAY">+ Add Day</option>
            </select>
          </div>

          {/* Time Picker */}
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-[#17213D]/65 uppercase tracking-wider flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-[#17213D]/50" />
              <span>Scheduled Time</span>
            </label>
            <input
              type="text"
              required
              placeholder="e.g. 06:00 PM"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className="w-full bg-blue-50/50 border border-blue-200/20 focus:border-[#2563EB]/40 rounded-xl py-2.5 px-4 text-xs text-[#17213D] focus:outline-none transition-all placeholder-[#17213D]/45 font-medium"
            />
          </div>

          {/* Activity / Title */}
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-[#17213D]/65 uppercase tracking-wider flex items-center gap-1.5">
              <ClipboardList className="h-3.5 w-3.5 text-[#17213D]/50" />
              <span>Activity / Event Title</span>
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Departure from Hotel / Dinner"
              value={activity}
              onChange={(e) => setActivity(e.target.value)}
              className="w-full bg-blue-50/50 border border-blue-200/20 focus:border-[#2563EB]/40 rounded-xl py-2.5 px-4 text-xs text-[#17213D] focus:outline-none transition-all placeholder-[#17213D]/45 font-medium"
            />
          </div>

          {/* Location */}
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-[#17213D]/65 uppercase tracking-wider flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-[#17213D]/50" />
              <span>Event Location</span>
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Tokyo Station / Restaurant Gion"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="w-full bg-blue-50/50 border border-blue-200/20 focus:border-[#2563EB]/40 rounded-xl py-2.5 px-4 text-xs text-[#17213D] focus:outline-none transition-all placeholder-[#17213D]/45 font-medium"
            />
          </div>

          {/* Optional Notes */}
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-[#17213D]/65 uppercase tracking-wider">
              Optional Notes / Guidelines
            </label>
            <textarea
              placeholder="Provide directions, dietary reminders, or transport info..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows="3"
              className="w-full bg-blue-50/50 border border-blue-200/20 focus:border-[#2563EB]/40 rounded-xl py-2.5 px-4 text-xs text-[#17213D] focus:outline-none transition-all placeholder-[#17213D]/45 font-medium resize-none"
            />
          </div>

          {/* Submit */}
          <div className="pt-4 flex justify-end gap-3 border-t border-blue-200/10">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl text-xs font-bold border border-blue-200/30 hover:bg-blue-100/35 text-[#17213D]/80 transition-all bg-white/40"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-bold text-xs px-5 py-2.5 rounded-xl shadow-md shadow-[#2563EB]/10 transition-all"
            >
              Save Schedule
            </button>
          </div>

        </form>

      </div>

    </div>
  );
}
