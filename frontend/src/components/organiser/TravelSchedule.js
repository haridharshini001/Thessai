import React, { useState, useEffect } from "react";
import { 
  Calendar, Clock, MapPin, Plus, Edit2, Trash2, 
  Info, AlertCircle 
} from "lucide-react";
import { organiserApi } from "@/services/organiserApi";
import ScheduleDialog from "./ScheduleDialog";
import { toast } from "sonner";

// Time parsing helper to calculate minutes from midnight for chronological sorting
const parseTimeToMinutes = (timeStr) => {
  if (!timeStr) return 0;
  const match = timeStr.match(/^(\d+):(\d+)\s*(AM|PM)$/i);
  if (!match) return 0;
  let hours = parseInt(match[1], 10);
  const minutes = parseInt(match[2], 10);
  const ampm = match[3].toUpperCase();
  
  if (ampm === "PM" && hours !== 12) hours += 12;
  if (ampm === "AM" && hours === 12) hours = 0;
  
  return hours * 60 + minutes;
};

export default function TravelSchedule() {
  const [schedule, setSchedule] = useState([]);
  const [availableDays, setAvailableDays] = useState(["Day 1", "Day 2"]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);

  const fetchScheduleAndDays = async () => {
    try {
      const [scheduleData, daysData] = await Promise.all([
        organiserApi.getSchedule(),
        organiserApi.getAvailableDays()
      ]);
      setSchedule(scheduleData);
      setAvailableDays(daysData);
      setLoading(false);
    } catch (err) {
      console.error(err);
      toast.error("Failed to load travel schedule.");
    }
  };

  useEffect(() => {
    fetchScheduleAndDays();
  }, []);

  const handleAddDay = async (newDayName) => {
    if (availableDays.includes(newDayName)) return;
    const updatedDays = [...availableDays, newDayName];
    setAvailableDays(updatedDays);
    await organiserApi.saveAvailableDays(updatedDays);
    toast.success(`${newDayName} created successfully!`);
  };

  const handleOpenAdd = () => {
    setSelectedItem(null);
    setDialogOpen(true);
  };

  const handleOpenEdit = (item) => {
    setSelectedItem(item);
    setDialogOpen(true);
  };

  const handleSaveItem = async (fields) => {
    try {
      if (fields.id) {
        // Edit flow
        const updated = await organiserApi.updateScheduleItem(fields);
        setSchedule(schedule.map(s => s.id === fields.id ? updated : s));
        toast.success("Schedule item updated successfully!");
      } else {
        // Add flow
        const added = await organiserApi.createScheduleItem(fields);
        setSchedule([...schedule, added]);
        toast.success("Schedule item added successfully!");
      }
      setDialogOpen(false);
    } catch (err) {
      toast.error("Error saving schedule item.");
    }
  };

  const handleDeleteItem = async (id) => {
    if (!window.confirm("Are you sure you want to delete this activity?")) return;

    try {
      await organiserApi.deleteScheduleItem(id);
      setSchedule(schedule.filter(s => s.id !== id));
      toast.success("Schedule item deleted successfully!");
    } catch (err) {
      toast.error("Error deleting schedule item.");
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[300px]">
        <div className="animate-spin rounded-full h-8 w-8 border-3 border-teal-500 border-t-transparent"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      
      {/* Actions header */}
      <div className="flex items-center justify-between bg-card border border-blue-200/20 p-5 rounded-2xl shadow-sm text-left">
        <div className="flex items-center gap-2">
          <Calendar className="h-5 w-5 text-accent" />
          <h3 className="font-outfit font-bold text-lg text-[#17213D]">Active Timeline</h3>
        </div>
        
        <button
          onClick={handleOpenAdd}
          className="flex items-center gap-1 bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-bold text-xs px-4 py-2.5 rounded-xl shadow-md shadow-[#2563EB]/15 transition-all active:scale-[0.97]"
        >
          <Plus className="h-4 w-4" strokeWidth={2.5} />
          <span>Add Activity</span>
        </button>
      </div>

      {/* Dynamic Day-Wise Columns/Sections */}
      <div className="flex flex-col md:flex-row gap-6 items-start overflow-x-auto pb-4 w-full">
        {availableDays.map((dayName) => {
          // Filter activities for this day (fallback undefined to Day 1 for safety)
          const dayActivities = schedule.filter(
            (item) => item.day === dayName || (!item.day && dayName === "Day 1")
          );
          
          // Sort chronologically by time
          const sortedActivities = dayActivities.sort(
            (a, b) => parseTimeToMinutes(a.time) - parseTimeToMinutes(b.time)
          );

          return (
            <div 
              key={dayName} 
              className="bg-card border border-blue-200/20 rounded-[20px] p-5 md:p-6 shadow-sm flex flex-col w-full md:w-[350px] flex-shrink-0 text-left"
            >
              {/* Day Section Header */}
              <div className="pb-4 mb-5 border-b border-blue-200/10 flex items-center justify-between">
                <h4 className="font-outfit font-extrabold text-sm md:text-base text-[#17213D] uppercase tracking-wider">
                  {dayName}
                </h4>
                <span className="text-[10px] font-bold text-[#2563EB] bg-[#2563EB]/10 px-2.5 py-0.8 rounded-full">
                  {sortedActivities.length} {sortedActivities.length === 1 ? "Activity" : "Activities"}
                </span>
              </div>

              {/* Day timeline activities list */}
              <div className="space-y-6 relative pl-5 before:absolute before:left-[7px] before:top-2 before:bottom-2 before:w-[1.5px] before:bg-blue-200/30">
                {sortedActivities.map((item) => (
                  <div key={item.id} className="relative group">
                    
                    {/* Timeline Dot Indicator */}
                    <span className="absolute -left-[19px] top-1.5 h-3 w-3 rounded-full border-2 border-card bg-[#2563EB] shadow-sm transition-transform duration-200 group-hover:scale-125 z-10" />

                    <div className="flex flex-col gap-1.5 min-w-0">
                      {/* Time & Location */}
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <span className="text-[9px] font-extrabold text-[#2563EB] bg-[#2563EB]/10 px-2 py-0.5 rounded-md flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          <span>{item.time}</span>
                        </span>
                        
                        <span className="text-[10px] text-[#17213D]/60 flex items-center gap-1 truncate max-w-[130px]">
                          <MapPin className="h-3 w-3 text-[#17213D]/50" />
                          <span className="truncate">{item.location}</span>
                        </span>
                      </div>

                      {/* Title */}
                      <h5 className="font-outfit font-bold text-xs md:text-sm text-[#17213D]">
                        {item.activity}
                      </h5>

                      {/* Notes */}
                      {item.notes && (
                        <p className="text-[10px] text-[#17213D]/70 bg-blue-50/50 p-2.5 rounded-xl border border-blue-200/10 leading-relaxed">
                          {item.notes}
                        </p>
                      )}

                      {/* Edit/Delete controls */}
                      <div className="flex items-center gap-2.5 mt-1 opacity-90 md:opacity-0 group-hover:opacity-100 transition-opacity duration-150">
                        <button
                          onClick={() => handleOpenEdit(item)}
                          className="p-1 rounded-md border border-blue-200/30 hover:bg-blue-100/30 text-[#17213D]/70 hover:text-accent bg-white/40 transition-all text-[10px] font-bold flex items-center gap-1"
                          title="Edit"
                        >
                          <Edit2 className="h-3 w-3" />
                          <span>Edit</span>
                        </button>
                        <button
                          onClick={() => handleDeleteItem(item.id)}
                          className="p-1 rounded-md border border-blue-200/30 hover:bg-blue-100/30 text-[#17213D]/70 hover:text-rose-500 bg-white/40 transition-all text-[10px] font-bold flex items-center gap-1"
                          title="Delete"
                        >
                          <Trash2 className="h-3 w-3" />
                          <span>Delete</span>
                        </button>
                      </div>

                    </div>
                  </div>
                ))}

                {sortedActivities.length === 0 && (
                  <div className="text-center py-10 text-[#17213D]/55 text-xs italic pl-0">
                    No activities added yet
                  </div>
                )}
              </div>

            </div>
          );
        })}
      </div>

      {/* Pop up form Dialog overlay */}
      {dialogOpen && (
        <ScheduleDialog
          item={selectedItem}
          availableDays={availableDays}
          onAddDay={handleAddDay}
          onClose={() => setDialogOpen(false)}
          onSave={handleSaveItem}
        />
      )}

    </div>
  );
}
