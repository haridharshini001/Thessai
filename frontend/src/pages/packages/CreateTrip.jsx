import React, { useState, useEffect } from "react";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import { BACKEND_URL } from "../../lib/api";
import { useAuth } from "../../contexts/AuthContext";
import { 
  ArrowLeft, ArrowRight, Save, Plus, Trash2, CheckCircle, 
  MapPin, Calendar, Clock, DollarSign, Shield, Leaf, Truck, Home,
  Coffee, Compass, Check, FileText, Users, Eye, HelpCircle
} from "lucide-react";
import { toast, Toaster } from "sonner";
import AdminLayout from "../../components/admin/AdminLayout";

export default function CreateTrip() {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const editId = searchParams.get("editId");

  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);

  // Core package parameters state
  const [formData, setFormData] = useState({
    title: "",
    short_description: "",
    description: "",
    cover_image: "https://images.unsplash.com/photo-1566837430541-118fa0ef2b77?q=80&w=800",
    gallery: [
      "https://images.unsplash.com/photo-1595815771614-ade9d652a65d?q=80&w=600",
      "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=600"
    ],
    trip_type: "Mountains",
    start_location: "",
    destinations: [
      { name: "", description: "", image: "", duration: "", order: 1 }
    ],
    start_date: "",
    end_date: "",
    days: 3,
    nights: 2,
    reporting_date: "",
    reporting_time: "09:00 AM",
    pickup_location: "",
    drop_location: "",
    max_capacity: 30,
    price_adult: 0,
    price_child: 0,
    price_infant: 0,
    taxes: 0,
    additional_fees: 0,
    discount: 0,
    inclusions: ["4-Star Hotel accommodation", "Shared EV / Coach transit", "Breakfast & Dinner meals"],
    exclusions: ["Train / flight tickets to reporting target", "Pre-checkout lunch meals", "Personal shopping expenses"],
    transportation: {
      vehicle_type: "Shared AC coach",
      pickup: "",
      drop: "",
      local_transport: "Electric bus shuttle",
      airport_transfer: "Yes"
    },
    accommodation: {
      hotel_name: "",
      location: "",
      nights: 2,
      room_type: "Eco Lodge Double Sharing",
      occupancy: "Double",
      check_in: "12:00 PM",
      check_out: "11:00 AM",
      meal_plan: "MAP (Breakfast & Dinner)"
    },
    activities: [
      { name: "Day Trekking Tour", is_optional: false },
      { name: "Local Handicrafts Walking Tour", is_optional: true }
    ],
    itinerary: [
      { day_number: 1, title: "Grand Arrival & Sightseeing", description: "Arrive at primary pickup hub, complete check-in, rest up, and head for a short local introductory orientation.", meals: ["Dinner"], activities: ["Local walking tour"], notes: "Wear light trekking shoes." },
      { day_number: 2, title: "Scenic Valley Trekking & Activities", description: "Start early for key destination valley peak. Scenic photography sessions and optional paragliding walks.", meals: ["Breakfast", "Dinner"], activities: ["Valley trekking"], notes: "Keep water bottles handy." },
      { day_number: 3, title: "Departure Checkouts", description: "Breakfast checkout at hotel, group market strolls, and timely drop back to target airport hub terminal.", meals: ["Breakfast"], activities: ["Market stroll"], notes: "Ensure double checks on govt credentials." }
    ],
    cancellation_policy: "15 days before departure give 100% refund. 7-14 days gives 50% refund. Inside 7 days: No refund.",
    refund_policy: "Refunds processed within 7 working days to primary booking bank accounts.",
    booking_deadline: "",
    terms_conditions: "All room allocations on twin double sharing configurations. Postpaid Cellular sim cards recommended.",
    important_instructions: "Please report at least 30 minutes before departure coordinates.",
    things_to_carry: "Warm jacket fleece, sunglasses screen, reusable water containers, personal medicine set.",
    status: "draft",
    sustainability: {
      shared_transportation: true,
      eco_friendly_accommodation: true,
      description: "Low-carbon electric fleet group coaches utilized locally."
    }
  });

  // Edit package lookup
  useEffect(() => {
    if (editId) {
      fetchEditPackage();
    }
  }, [editId]);

  const fetchEditPackage = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${BACKEND_URL}/api/trips/${editId}`);
      if (res.ok) {
        const data = await res.json();
        if (data.trip) {
          setFormData(data.trip);
          toast.info("Package data loaded for editing");
        }
      } else {
        toast.error("Failed to load tour details to edit");
      }
    } catch (err) {
      console.error(err);
      toast.error("Error connecting to trips database");
    } finally {
      setLoading(false);
    }
  };

  const handleTextChange = (e, objectKey = null) => {
    const { name, value } = e.target;
    if (objectKey) {
      setFormData(prev => ({
        ...prev,
        [objectKey]: {
          ...prev[objectKey],
          [name]: value
        }
      }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  const handleNumChange = (e, objectKey = null) => {
    const { name, value } = e.target;
    const numVal = value === "" ? 0 : parseFloat(value);
    if (objectKey) {
      setFormData(prev => ({
        ...prev,
        [objectKey]: {
          ...prev[objectKey],
          [name]: numVal
        }
      }));
    } else {
      setFormData(prev => ({ ...prev, [name]: numVal }));
    }
  };

  const handleDaysChange = (e) => {
    const dVal = parseInt(e.target.value) || 1;
    setFormData(prev => {
      const updatedItinerary = [...prev.itinerary];
      if (updatedItinerary.length < dVal) {
        for (let i = updatedItinerary.length + 1; i <= dVal; i++) {
          updatedItinerary.push({
            day_number: i,
            title: `Explorer Day ${i}`,
            description: "Explore local spots and regional points of interest. Activities and details to be updated.",
            meals: ["Breakfast"],
            activities: [],
            notes: ""
          });
        }
      } else if (updatedItinerary.length > dVal) {
        updatedItinerary.splice(dVal);
      }

      return {
        ...prev,
        days: dVal,
        nights: Math.max(0, dVal - 1),
        itinerary: updatedItinerary,
        accommodation: {
          ...prev.accommodation,
          nights: Math.max(0, dVal - 1)
        }
      };
    });
  };

  // Dynamic Array Updates (Destinations)
  const addDestination = () => {
    setFormData(prev => ({
      ...prev,
      destinations: [
        ...prev.destinations,
        { name: "", description: "", image: "", duration: "", order: prev.destinations.length + 1 }
      ]
    }));
  };

  const removeDestination = (idx) => {
    if (formData.destinations.length <= 1) {
      toast.warning("Must include at least 1 destination point");
      return;
    }
    setFormData(prev => {
      const copy = [...prev.destinations];
      copy.splice(idx, 1);
      return { ...prev, destinations: copy };
    });
  };

  const handleDestField = (idx, field, value) => {
    setFormData(prev => {
      const copy = [...prev.destinations];
      copy[idx][field] = value;
      return { ...prev, destinations: copy };
    });
  };

  // Dynamic Array Updates (Itineraries)
  const handleItineraryDay = (idx, field, value) => {
    setFormData(prev => {
      const copy = [...prev.itinerary];
      copy[idx][field] = value;
      return { ...prev, itinerary: copy };
    });
  };

  const handleItineraryMeals = (dayIdx, mealName) => {
    setFormData(prev => {
      const copy = [...prev.itinerary];
      const curMeals = copy[dayIdx].meals || [];
      if (curMeals.includes(mealName)) {
        copy[dayIdx].meals = curMeals.filter(m => m !== mealName);
      } else {
        copy[dayIdx].meals = [...curMeals, mealName];
      }
      return { ...prev, itinerary: copy };
    });
  };

  // Inclusions/Exclusions helpers
  const handleStringArrayAdd = (field) => {
    setFormData(prev => ({
      ...prev,
      [field]: [...prev[field], ""]
    }));
  };

  const handleStringArrayRemove = (field, idx) => {
    setFormData(prev => {
      const copy = [...prev[field]];
      copy.splice(idx, 1);
      return { ...prev, [field]: copy };
    });
  };

  const handleStringArrayChange = (field, idx, val) => {
    setFormData(prev => {
      const copy = [...prev[field]];
      copy[idx] = val;
      return { ...prev, [field]: copy };
    });
  };

  // Handle Save
  const handleSavePackage = async (statusOverride = null) => {
    if (!currentUser) return;
    setLoading(true);

    const checkStatus = statusOverride || formData.status || "draft";
    try {
      const method = editId ? "PUT" : "POST";
      const url = editId 
        ? `${BACKEND_URL}/api/trips/${editId}?organizer_email=${encodeURIComponent(currentUser.email)}`
        : `${BACKEND_URL}/api/trips?organizer_email=${encodeURIComponent(currentUser.email)}`;

      const payload = {
        ...formData,
        status: checkStatus,
        start_location: formData.start_location || formData.destinations[0]?.name || "Airport Hub",
        pickup_location: formData.pickup_location || formData.start_location || "Airport Hub",
        drop_location: formData.drop_location || formData.pickup_location || "Airport Hub"
      };

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        const savedData = await res.json();
        // Auto-broadcast notification when publishing a trip
        if (checkStatus === "published") {
          try {
            const tripId = savedData?.trip?.id || editId;
            if (tripId) {
              await fetch(
                `${BACKEND_URL}/api/trips/${tripId}/broadcast?organizer_email=${encodeURIComponent(currentUser.email)}`,
                { method: "POST" }
              );
            }
          } catch (broadcastErr) {
            // Non-fatal — trip is still saved; broadcast can be triggered manually
            console.warn("Auto-broadcast failed:", broadcastErr);
          }
        }
        toast.success(checkStatus === "published" ? "Tour Package Published & broadcast sent!" : "Tour Package Saved as Draft!");
        navigate("/admin/trips");
      } else {
        const errData = await res.json();
        toast.error(errData.detail || "Failed to record package details inside database");
      }
    } catch (err) {
      console.error(err);
      toast.error("Network error during package submission");
    } finally {
      setLoading(false);
    }
  };

  const stepCount = 10;
  const nextStep = () => setCurrentStep(prev => Math.min(stepCount, prev + 1));
  const prevStep = () => setCurrentStep(prev => Math.max(1, prev - 1));

  // Render input wrapper function to keep code clean and styled
  const renderInput = (label, name, value, onChange, placeholder = "", type = "text", required = false) => (
    <div className="space-y-1.5 font-inter">
      <label className="block text-xs font-bold text-gray-700 uppercase tracking-wide">{label} {required && <span className="text-red-500">*</span>}</label>
      <input
        type={type}
        name={name}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        required={required}
        className="w-full bg-white text-gray-900 border border-gray-300 focus:border-[#16a34a] focus:ring-2 focus:ring-[#16a34a]/10 rounded-xl px-4 py-2.5 transition-all text-sm outline-none"
      />
    </div>
  );

  const renderTextarea = (label, name, value, onChange, placeholder = "", rows = 4, required = false) => (
    <div className="space-y-1.5 font-inter">
      <label className="block text-xs font-bold text-gray-700 uppercase tracking-wide">{label} {required && <span className="text-red-500">*</span>}</label>
      <textarea
        name={name}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        rows={rows}
        required={required}
        className="w-full bg-white text-gray-900 border border-gray-300 focus:border-[#16a34a] focus:ring-2 focus:ring-[#16a34a]/10 rounded-xl px-4 py-2.5 transition-all text-sm outline-none resize-none"
      />
    </div>
  );

  return (
    <AdminLayout
      title={editId ? "Edit Tour Package" : "Create New Trip"}
      subtitle={editId ? "Update your existing travel package details and update live trips." : "Build and publish a complete travel package for your customers."}
    >
      <Toaster position="top-right" theme="light" richColors />

      {/* Main wizard cards wrapper */}
      <div className="max-w-5xl mx-auto space-y-8 font-inter">
        
        {/* Horizontal Wizard Pipeline */}
        <div className="bg-white border border-gray-200 rounded-3xl p-5 shadow-sm overflow-x-auto">
          <div className="flex items-center justify-between min-w-[800px] px-2">
            {Array.from({ length: stepCount }).map((_, i) => {
              const stepNum = i + 1;
              const isActive = currentStep === stepNum;
              const isCompleted = currentStep > stepNum;
              const titles = [
                "Basic Info", "Destinations", "Itinerary", "Transport", 
                "Lodging", "Meals & Acts", "Pricing", "Capacity", "Policies", "Preview"
              ];
              
              return (
                <React.Fragment key={stepNum}>
                  <button
                    type="button"
                    onClick={() => setCurrentStep(stepNum)}
                    className="flex flex-col items-center gap-1 focus:outline-none cursor-pointer"
                  >
                    <div className={`h-8 w-8 rounded-full flex items-center justify-center font-bold text-xs transition-all duration-200 ${
                      isActive 
                        ? "bg-[#16a34a] text-white ring-4 ring-green-100" 
                        : isCompleted 
                        ? "bg-green-150 text-[#16a34a] border border-[#16a34a]/30" 
                        : "bg-gray-100 text-gray-400 border border-gray-250"
                    }`}>
                      {isCompleted ? <Check className="h-4 w-4" /> : stepNum}
                    </div>
                    <span className={`text-[10px] uppercase font-bold tracking-wider ${isActive ? "text-[#16a34a]" : "text-gray-400"}`}>
                      {titles[i]}
                    </span>
                  </button>

                  {stepNum < stepCount && (
                    <div className={`flex-1 h-[2px] mx-2 ${currentStep > stepNum ? "bg-[#16a34a]/50" : "bg-gray-100"}`} />
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>

        {/* Wizard Panel Content */}
        <div className="bg-white border border-gray-200 rounded-3xl p-6 md:p-10 shadow-sm min-h-[400px]">
          <form onSubmit={(e) => { e.preventDefault(); }} className="space-y-8">
            
            {/* STEP 1: BASIC DETAILS */}
            {currentStep === 1 && (
              <div className="space-y-6">
                <h3 className="text-lg font-bold text-gray-800 flex items-center gap-1.5 pb-3 border-b border-gray-100">
                  <FileText className="h-5 w-5 text-[#16a34a]" /> 1. Basic Travel Details
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="md:col-span-2">
                    {renderInput("Trip Title", "title", formData.title, handleTextChange, "E.g., Kashmir Escape, Serene Goa Gateway", "text", true)}
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase tracking-wide mb-1.5">Trip Type Category *</label>
                    <select
                      name="trip_type"
                      value={formData.trip_type}
                      onChange={handleTextChange}
                      className="w-full bg-white text-gray-900 border border-gray-300 focus:border-[#16a34a] focus:ring-2 focus:ring-[#16a34a]/10 rounded-xl p-2.5 transition-all text-sm outline-none cursor-pointer"
                    >
                      {["Mountains", "Adventure", "Beach", "Wildlife", "Historical", "Religious", "Family", "Honeymoon", "Road Trip", "Camping", "Weekend", "Corporate"].map(c => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase tracking-wide mb-1.5 font-inter">Cover Image URL</label>
                    <input
                      type="text"
                      name="cover_image"
                      value={formData.cover_image}
                      onChange={handleTextChange}
                      placeholder="Paste cover photo internet link..."
                      className="w-full bg-white text-gray-900 border border-gray-300 focus:border-[#16a34a] focus:ring-2 focus:ring-[#16a34a]/10 rounded-xl px-4 py-2.5 transition-all text-sm outline-none"
                    />
                  </div>

                  {formData.cover_image && (
                    <div className="md:col-span-2 relative rounded-2xl overflow-hidden shadow-inner border border-gray-200 h-48 bg-gray-50">
                      <img src={formData.cover_image} alt="Trip cover preview" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setFormData(prev => ({ ...prev, cover_image: "" }))}
                        className="absolute bottom-3 right-3 bg-red-600 hover:bg-red-700 text-white text-xs font-bold py-1.5 px-3 rounded-lg transition-colors border-0 cursor-pointer shadow"
                      >
                        Remove Cover Image
                      </button>
                    </div>
                  )}

                  <div className="md:col-span-2 font-inter">
                    {renderInput("Short Teaser Description", "short_description", formData.short_description, handleTextChange, "E.g., Discover paradise on earth with this exclusive trip organizer package...", "text", true)}
                    <span className="text-[10px] text-gray-400 mt-1 block">Fitted dynamically in marketplace card descriptions.</span>
                  </div>

                  <div className="md:col-span-2">
                    {renderTextarea("Detailed Overview & Experiences", "description", formData.description, handleTextChange, "Write fully configured schedules details, landscape experiences, and key trip expectations here...", 5, true)}
                  </div>
                </div>
              </div>
            )}

            {/* STEP 2: DESTINATIONS */}
            {currentStep === 2 && (
              <div className="space-y-6">
                <div className="flex justify-between items-center pb-3 border-b border-gray-100 flex-wrap gap-2">
                  <h3 className="text-lg font-bold text-gray-800 flex items-center gap-1.5">
                    <MapPin className="h-5 w-5 text-[#16a34a]" /> 2. Destinations Visited
                  </h3>
                  <button
                    type="button"
                    onClick={addDestination}
                    className="px-3.5 py-1.5 bg-green-50 hover:bg-green-150 text-[#16a34a] border border-[#16a34a]/30 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Destination
                  </button>
                </div>

                <div className="space-y-6">
                  {formData.destinations.map((d, index) => (
                    <div key={index} className="bg-gray-50 border border-gray-205 rounded-2xl p-5 space-y-4 relative">
                      <div className="flex justify-between items-center border-b border-gray-200 pb-2">
                        <span className="text-xs font-extrabold text-[#16a34a]">Destination #{index + 1}</span>
                        {formData.destinations.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeDestination(index)}
                            className="bg-red-50 hover:bg-red-100 text-red-600 border border-red-200/50 rounded-lg text-xs font-semibold py-1 px-2.5 transition-colors cursor-pointer"
                          >
                            Remove Place
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                          <label className="block text-[10px] text-gray-650 uppercase font-extrabold mb-1">Place Name *</label>
                          <input
                            type="text"
                            required
                            placeholder="E.g., Srinagar"
                            value={d.name}
                            onChange={e => handleDestField(index, "name", e.target.value)}
                            className="w-full bg-white text-gray-900 border border-gray-300 focus:border-[#16a34a] focus:ring-2 focus:ring-[#16a34a]/10 rounded-xl px-3 py-2 text-xs outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-gray-650 uppercase font-extrabold mb-1">Duration</label>
                          <input
                            type="text"
                            placeholder="E.g., 2 Days"
                            value={d.duration}
                            onChange={e => handleDestField(index, "duration", e.target.value)}
                            className="w-full bg-white text-gray-900 border border-gray-300 focus:border-[#16a34a] focus:ring-2 focus:ring-[#16a34a]/10 rounded-xl px-3 py-2 text-xs outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-gray-655 uppercase font-extrabold mb-1">Image URL</label>
                          <input
                            type="text"
                            placeholder="Insert image address..."
                            value={d.image}
                            onChange={e => handleDestField(index, "image", e.target.value)}
                            className="w-full bg-white text-gray-900 border border-gray-300 focus:border-[#16a34a] focus:ring-2 focus:ring-[#16a34a]/10 rounded-xl px-3 py-2 text-xs outline-none"
                          />
                        </div>
                        <div className="md:col-span-3">
                          <label className="block text-[10px] text-gray-650 uppercase font-extrabold mb-1">Describe Place Highlights</label>
                          <input
                            type="text"
                            placeholder="E.g., Scenic boat rides, gardens, local markets..."
                            value={d.description}
                            onChange={e => handleDestField(index, "description", e.target.value)}
                            className="w-full bg-white text-gray-900 border border-gray-300 focus:border-[#16a34a] focus:ring-2 focus:ring-[#16a34a]/10 rounded-xl px-3 py-2 text-xs outline-none"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* STEP 3: DAY WISE ITINERARY */}
            {currentStep === 3 && (
              <div className="space-y-6">
                <div className="pb-3 border-b border-gray-100 flex items-center justify-between flex-wrap gap-2">
                  <div>
                    <h3 className="text-lg font-bold text-gray-800 flex items-center gap-1.5">
                      <Compass className="h-5 w-5 text-[#16a34a]" /> 3. Day-Wise Scheduled Itinerary
                    </h3>
                    <p className="text-xs text-gray-500 mt-1">Adjust trip days count below to automatically manage daily plan blocks.</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <label className="text-xs font-bold text-gray-700 uppercase">Days Duration:</label>
                    <input
                      type="number"
                      min={1}
                      value={formData.days}
                      onChange={handleDaysChange}
                      className="w-16 bg-white text-gray-900 border border-gray-300 focus:border-[#16a34a] focus:ring-2 focus:ring-[#16a34a]/10 rounded-lg p-1 text-xs text-center font-bold outline-none"
                    />
                  </div>
                </div>

                <div className="space-y-6 max-h-[450px] overflow-y-auto pr-2">
                  {formData.itinerary.map((day, idx) => (
                    <div key={idx} className="bg-gray-50 border border-gray-200 rounded-2xl p-5 space-y-4">
                      <span className="text-xs font-extrabold text-[#16a34a] uppercase tracking-wider block border-b border-gray-200 pb-1.5">
                        Day {day.day_number} Plan
                      </span>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="md:col-span-2">
                          <label className="block text-[10px] text-gray-650 uppercase font-extrabold mb-1">Daily Summary Title *</label>
                          <input
                            type="text"
                            required
                            placeholder="E.g., Arrival in Srinagar, evening boat ride"
                            value={day.title}
                            onChange={e => handleItineraryDay(idx, "title", e.target.value)}
                            className="w-full bg-white text-gray-900 border border-gray-300 focus:border-[#16a34a] focus:ring-2 focus:ring-[#16a34a]/10 rounded-xl px-3 py-2 text-xs outline-none"
                          />
                        </div>

                        <div className="md:col-span-2">
                          <label className="block text-[10px] text-gray-650 uppercase font-extrabold mb-1">Day schedule details *</label>
                          <textarea
                            required
                            rows={3}
                            placeholder="What experiences, transfers, details are included today?"
                            value={day.description}
                            onChange={e => handleItineraryDay(idx, "description", e.target.value)}
                            className="w-full bg-white text-gray-900 border border-gray-300 focus:border-[#16a34a] focus:ring-2 focus:ring-[#16a34a]/10 rounded-xl px-3 py-2 text-xs outline-none resize-none"
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] text-gray-650 uppercase font-extrabold mb-1.5">Meals Provided Today</label>
                          <div className="flex gap-4 text-xs font-bold text-gray-600">
                            {["Breakfast", "Lunch", "Dinner"].map(meal => (
                              <label key={meal} className="flex items-center gap-1.5 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={day.meals?.includes(meal)}
                                  onChange={() => handleItineraryMeals(idx, meal)}
                                  className="w-4 h-4 text-[#16a34a] focus:ring-0 border-gray-300 rounded"
                                />
                                {meal}
                              </label>
                            ))}
                          </div>
                        </div>

                        <div>
                          <label className="block text-[10px] text-gray-650 uppercase font-extrabold mb-1">Day Pre-cautions / Notes</label>
                          <input
                            type="text"
                            placeholder="E.g., High altitude, heavy woolens recommended"
                            value={day.notes}
                            onChange={e => handleItineraryDay(idx, "notes", e.target.value)}
                            className="w-full bg-white text-gray-900 border border-gray-300 focus:border-[#16a34a] focus:ring-2 focus:ring-[#16a34a]/10 rounded-xl px-3 py-2 text-xs outline-none"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* STEP 4: TRANSPORTATION */}
            {currentStep === 4 && (
              <div className="space-y-6">
                <h3 className="text-lg font-bold text-gray-800 flex items-center gap-1.5 pb-3 border-b border-gray-100">
                  <Truck className="h-5 w-5 text-[#16a34a]" /> 4. Transportation Specifications
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {renderInput("Vehicle Type", "vehicle_type", formData.transportation?.vehicle_type || "", (e) => handleTextChange(e, "transportation"), "E.g., Shared AC Coach / Luxury SUV", "text")}
                  {renderInput("Sightseeing Transit Details", "local_transport", formData.transportation?.local_transport || "", (e) => handleTextChange(e, "transportation"), "E.g., Shared EV Electric Bus Shuttles", "text")}
                  
                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase tracking-wide mb-1.5">Airport Pick & Drop Transfer *</label>
                    <select
                      name="airport_transfer"
                      value={formData.transportation?.airport_transfer || "Yes"}
                      onChange={(e) => handleTextChange(e, "transportation")}
                      className="w-full bg-white text-gray-900 border border-gray-300 focus:border-[#16a34a] focus:ring-2 focus:ring-[#16a34a]/10 rounded-xl p-2.5 transition-all text-sm outline-none cursor-pointer"
                    >
                      <option value="Yes">Yes, included in package</option>
                      <option value="No">No, self departure reports required</option>
                    </select>
                  </div>

                  {renderInput("Start Date *", "start_date", formData.start_date, handleTextChange, "", "date", true)}
                  {renderInput("Return Date *", "end_date", formData.end_date, handleTextChange, "", "date", true)}
                  
                  {renderInput("Reporting Date *", "reporting_date", formData.reporting_date, handleTextChange, "", "date", true)}
                  {renderInput("Reporting Time *", "reporting_time", formData.reporting_time, handleTextChange, "E.g., 09:00 AM", "text", true)}
                  
                  {renderInput("Pickup Terminal Hub *", "pickup_location", formData.pickup_location, handleTextChange, "E.g., Srinagar Airport Terminal 1", "text", true)}
                  {renderInput("Drop Terminal Hub *", "drop_location", formData.drop_location, handleTextChange, "E.g., Srinagar Airport Departure Hub", "text", true)}
                </div>
              </div>
            )}

            {/* STEP 5: ACCOMMODATION */}
            {currentStep === 5 && (
              <div className="space-y-6">
                <h3 className="text-lg font-bold text-gray-800 flex items-center gap-1.5 pb-3 border-b border-gray-100">
                  <Home className="h-5 w-5 text-[#16a34a]" /> 5. Lodging & Hotel Accommodations
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {renderInput("Default Hotel / Eco-Resort Name *", "hotel_name", formData.accommodation?.hotel_name || "", (e) => handleTextChange(e, "accommodation"), "E.g., Kashmir Green Resort, Swiss Wooden Lodges", "text", true)}
                  {renderInput("Hotel General Location", "location", formData.accommodation?.location || "", (e) => handleTextChange(e, "accommodation"), "E.g., Srinagar & Pahalgam Valleys", "text")}
                  {renderInput("Room Allocation Type", "room_type", formData.accommodation?.room_type || "", (e) => handleTextChange(e, "accommodation"), "E.g., Deluxe Double Bed Sharing", "text")}
                  {renderInput("Occupancy Configuration", "occupancy", formData.accommodation?.occupancy || "", (e) => handleTextChange(e, "accommodation"), "E.g., Double / Triple Sharing", "text")}
                  {renderInput("Nights Lodging count", "nights", formData.accommodation?.nights || 0, (e) => handleNumChange(e, "accommodation"), "", "number")}

                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase tracking-wide mb-1.5">Meal Plan Option</label>
                    <select
                      name="meal_plan"
                      value={formData.accommodation?.meal_plan || "MAP (Breakfast & Dinner)"}
                      onChange={(e) => handleTextChange(e, "accommodation")}
                      className="w-full bg-white text-gray-900 border border-gray-300 focus:border-[#16a34a] focus:ring-2 focus:ring-[#16a34a]/10 rounded-xl p-2.5 transition-all text-sm outline-none cursor-pointer"
                    >
                      <option value="MAP (Breakfast & Dinner)">MAP (Breakfast & Dinner Included)</option>
                      <option value="AP (All Meals)">AP (Breakfast, Lunch & Dinner Included)</option>
                      <option value="CP (Continental Breakfast)">CP (Breakfast Only Included)</option>
                      <option value="EP (Room Only)">EP (No meals included)</option>
                    </select>
                  </div>

                  {renderInput("Hotel Check-In Time", "check_in", formData.accommodation?.check_in || "12:00 PM", (e) => handleTextChange(e, "accommodation"), "E.g., 12:00 PM", "text")}
                  {renderInput("Hotel Check-Out Time", "check_out", formData.accommodation?.check_out || "11:00 AM", (e) => handleTextChange(e, "accommodation"), "E.g., 11:00 AM", "text")}
                </div>
              </div>
            )}

            {/* STEP 6: MEALS & ACTIVITIES & SUSTAINABILITY */}
            {currentStep === 6 && (
              <div className="space-y-6">
                <h3 className="text-lg font-bold text-gray-800 flex items-center gap-1.5 pb-3 border-b border-gray-100">
                  <Coffee className="h-5 w-5 text-[#16a34a]" /> 6. Key Experiences & Green Standards
                </h3>

                <div className="bg-green-50/30 border border-green-200/50 rounded-2xl p-6 space-y-4">
                  <h4 className="text-sm font-bold text-[#16a34a] flex items-center gap-1.5">
                    <Leaf className="h-4.5 w-4.5" /> Eco-Friendly Sustainability Options
                  </h4>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <label className="flex items-start gap-3 cursor-pointer p-2.5 hover:bg-green-50/50 rounded-xl transition-all">
                      <input
                        type="checkbox"
                        checked={formData.sustainability?.shared_transportation || false}
                        onChange={e => setFormData(prev => ({
                          ...prev,
                          sustainability: {
                            ...prev.sustainability,
                            shared_transportation: e.target.checked
                          }
                        }))}
                        className="w-4.5 h-4.5 text-[#16a34a] border-gray-300 rounded focus:ring-0 mt-0.5"
                      />
                      <div>
                        <span className="text-xs font-bold text-gray-800 block">Carbon-Saving Shared Transit</span>
                        <span className="text-[10px] text-gray-500">Local coaches and electric groups reduce CO2 impact.</span>
                      </div>
                    </label>

                    <label className="flex items-start gap-3 cursor-pointer p-2.5 hover:bg-green-50/50 rounded-xl transition-all">
                      <input
                        type="checkbox"
                        checked={formData.sustainability?.eco_friendly_accommodation || false}
                        onChange={e => setFormData(prev => ({
                          ...prev,
                          sustainability: {
                            ...prev.sustainability,
                            eco_friendly_accommodation: e.target.checked
                          }
                        }))}
                        className="w-4.5 h-4.5 text-[#16a34a] border-gray-300 rounded focus:ring-0 mt-0.5"
                      />
                      <div>
                        <span className="text-xs font-bold text-gray-800 block">Green Certified Accommodations</span>
                        <span className="text-[10px] text-gray-500">Solar resorts, plastic-free guidelines.</span>
                      </div>
                    </label>

                    <div className="md:col-span-2 pt-2">
                      <label className="block text-[10px] text-gray-650 uppercase font-extrabold mb-1">Carbon Reduction Description Details</label>
                      <input
                        type="text"
                        value={formData.sustainability?.description || ""}
                        onChange={e => setFormData(prev => ({
                          ...prev,
                          sustainability: {
                            ...prev.sustainability,
                            description: e.target.value
                          }
                        }))}
                        placeholder="E.g., Group EV transport and checkouts save approx. 120kg CO2 per capita..."
                        className="w-full bg-white text-gray-900 border border-gray-300 focus:border-[#16a34a] focus:ring-2 focus:ring-[#16a34a]/10 rounded-xl px-3 py-2 text-xs outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Shared inclusion lists */}
                  <div className="space-y-4">
                    <div className="flex justify-between items-center border-b border-gray-100 pb-2">
                      <span className="text-xs font-extrabold text-gray-700 uppercase tracking-widest flex items-center gap-1">✓ Inclusions</span>
                      <button
                        type="button"
                        onClick={() => handleStringArrayAdd("inclusions")}
                        className="text-[10px] font-bold text-[#16a34a] hover:underline cursor-pointer"
                      >
                        + Add inclusion
                      </button>
                    </div>
                    <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                      {formData.inclusions.map((v, idx) => (
                        <div key={idx} className="flex gap-2 items-center">
                          <input
                            type="text"
                            required
                            value={v}
                            placeholder="E.g., Breakfast buffet"
                            onChange={e => handleStringArrayChange("inclusions", idx, e.target.value)}
                            className="flex-1 bg-white border border-gray-300 rounded-lg px-2.5 py-1.5 text-xs outline-none focus:border-[#16a34a]"
                          />
                          <button
                            type="button"
                            onClick={() => handleStringArrayRemove("inclusions", idx)}
                            className="text-red-500 hover:text-red-750 font-bold text-xs cursor-pointer border-0 bg-transparent px-1"
                          >
                            ✕
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="flex justify-between items-center border-b border-gray-100 pb-2">
                      <span className="text-xs font-extrabold text-gray-700 uppercase tracking-widest flex items-center gap-1">✕ Exclusions</span>
                      <button
                        type="button"
                        onClick={() => handleStringArrayAdd("exclusions")}
                        className="text-[10px] font-bold text-red-500 hover:underline cursor-pointer"
                      >
                        + Add exclusion
                      </button>
                    </div>
                    <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                      {formData.exclusions.map((v, idx) => (
                        <div key={idx} className="flex gap-2 items-center">
                          <input
                            type="text"
                            required
                            value={v}
                            placeholder="E.g., Flight tickets"
                            onChange={e => handleStringArrayChange("exclusions", idx, e.target.value)}
                            className="flex-1 bg-white border border-gray-300 rounded-lg px-2.5 py-1.5 text-xs outline-none focus:border-[#16a34a]"
                          />
                          <button
                            type="button"
                            onClick={() => handleStringArrayRemove("exclusions", idx)}
                            className="text-red-500 hover:text-red-750 font-bold text-xs cursor-pointer border-0 bg-transparent px-1"
                          >
                            ✕
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

              </div>
            )}

            {/* STEP 7: PRICING */}
            {currentStep === 7 && (
              <div className="space-y-6">
                <h3 className="text-lg font-bold text-gray-800 flex items-center gap-1.5 pb-3 border-b border-gray-100">
                  <DollarSign className="h-5 w-5 text-[#16a34a]" /> 7. Detailed Trip Pricing (INR)
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {renderInput("Adult Base Price (₹) *", "price_adult", formData.price_adult, handleNumChange, "0", "number", true)}
                  {renderInput("Child (Age 2-12) Price (₹)", "price_child", formData.price_child, handleNumChange, "0", "number")}
                  {renderInput("Infant (Under 2) Price (₹)", "price_infant", formData.price_infant, handleNumChange, "0", "number")}
                  {renderInput("Mandatory Taxes / GST (₹)", "taxes", formData.taxes, handleNumChange, "0", "number")}
                  {renderInput("Additional Admin Fees (₹)", "additional_fees", formData.additional_fees, handleNumChange, "0", "number")}
                  {renderInput("Early-bird Deductions/Discount (₹)", "discount", formData.discount, handleNumChange, "0", "number")}
                </div>

                <div className="border border-green-200 bg-green-50/20 p-5 rounded-2xl flex items-center justify-between gap-4 flex-wrap">
                  <div>
                    <h4 className="text-xs uppercase font-extrabold text-[#16a34a] tracking-wider">Estimate Package Base (Per adult)</h4>
                    <p className="text-[10px] text-gray-500">Calculated sum with adult price + taxes + additional fees - early bird discount.</p>
                  </div>
                  <div className="text-2xl font-black text-[#16a34a]">
                    ₹{(formData.price_adult + formData.taxes + formData.additional_fees - formData.discount).toLocaleString()}
                  </div>
                </div>
              </div>
            )}

            {/* STEP 8: CAPACITY & BOOKING STATUS */}
            {currentStep === 8 && (
              <div className="space-y-6">
                <h3 className="text-lg font-bold text-gray-800 flex items-center gap-1.5 pb-3 border-b border-gray-100">
                  <Users className="h-5 w-5 text-[#16a34a]" /> 8. Capacity & Deadline Rules
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {renderInput("Max Trip Seating Capacity *", "max_capacity", formData.max_capacity, handleNumChange, "30", "number", true)}
                  {renderInput("Last Date to Book *", "booking_deadline", formData.booking_deadline, handleTextChange, "", "date", true)}
                </div>

                {/* Seat Capacity bar */}
                <div className="bg-gray-50 border border-gray-200 p-6 rounded-2xl space-y-3 font-inter">
                  <h4 className="text-xs font-bold text-gray-700 uppercase tracking-widest">Seat Allocation Review</h4>
                  <div className="w-full bg-gray-200 h-3 rounded-full overflow-hidden">
                    <div className="bg-[#16a34a] h-full" style={{ width: `0%` }}></div>
                  </div>
                  <div className="flex justify-between items-center text-xs font-semibold text-gray-500">
                    <span>Total Seats limit: {formData.max_capacity}</span>
                    <span>Booked seats: 0</span>
                    <span>Seats remaining: {formData.max_capacity}</span>
                  </div>
                </div>
              </div>
            )}

            {/* STEP 9: POLICIES */}
            {currentStep === 9 && (
              <div className="space-y-6">
                <h3 className="text-lg font-bold text-gray-800 flex items-center gap-1.5 pb-3 border-b border-gray-100">
                  <Shield className="h-5 w-5 text-[#16a34a]" /> 9. Terms, Guidelines & Policies
                </h3>

                <div className="space-y-4">
                  {renderTextarea("Cancellation Policy rules *", "cancellation_policy", formData.cancellation_policy, handleTextChange, "E.g., Full refund 15 days before departure, 0% refund inside 7 days...", 2, true)}
                  {renderTextarea("Refund Processing timelines", "refund_policy", formData.refund_policy, handleTextChange, "E.g., Bank refunds takes 5-7 business working days...", 2)}
                  {renderTextarea("Terms & Rules Condition guidelines *", "terms_conditions", formData.terms_conditions, handleTextChange, "E.g., Room occupancy guidelines, identity verifications, extra bed rules...", 2, true)}
                  {renderTextarea("Important Safety/Travel Instructions *", "important_instructions", formData.important_instructions, handleTextChange, "E.g., Pre-paid cellular networks do not operate. Report 40 min early...", 2, true)}
                  {renderInput("Things Travelers should Carry *", "things_to_carry", formData.things_to_carry, handleTextChange, "E.g., Warm gloves, water container, sunscreen skin lotions, medicine pack...", "text", true)}
                </div>
              </div>
            )}

            {/* STEP 10: PREVIEW FORM */}
            {currentStep === 10 && (
              <div className="space-y-8 font-inter">
                <div className="pb-3 border-b border-gray-150 flex items-center justify-between flex-wrap gap-2">
                  <div>
                    <h3 className="text-lg font-bold text-gray-800 flex items-center gap-1.5">
                      <Eye className="h-5 w-5 text-[#16a34a]" /> 10. Tour Package Preview
                    </h3>
                    <p className="text-xs text-gray-500 mt-0.5">Please review your travel configuration before publishing to users marketplace.</p>
                  </div>
                  <span className="text-[10px] bg-amber-50 text-amber-600 border border-amber-200 font-extrabold uppercase px-2.5 py-1 rounded-full">
                    Preview Mode
                  </span>
                </div>

                {/* Simulated Tour Detail View */}
                <div className="border border-gray-200 rounded-3xl overflow-hidden shadow-sm bg-white">
                  {formData.cover_image && (
                    <div className="w-full h-64 relative bg-gray-100">
                      <img src={formData.cover_image} alt={formData.title} className="w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent flex items-end p-6">
                        <div className="text-white space-y-1">
                          <span className="text-[10px] bg-[#16a34a] text-white font-extrabold px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                            {formData.trip_type}
                          </span>
                          <h2 className="text-2xl md:text-3xl font-black">{formData.title || "Tour Title"}</h2>
                          <div className="flex items-center gap-4 text-xs font-semibold text-gray-200">
                            <span>⏱ {formData.days} Days / {formData.nights} Nights</span>
                            <span>📍 Pickup: {formData.pickup_location || "Airport Hub"}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="p-6 md:p-8 space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      <div className="md:col-span-2 space-y-4">
                        <div className="space-y-1">
                          <h4 className="text-xs uppercase font-extrabold text-gray-400 tracking-wider">Short description Summary</h4>
                          <p className="text-sm font-semibold text-gray-700 leading-relaxed italic">"{formData.short_description || "No summary teaser defined"}"</p>
                        </div>

                        <div className="space-y-2.5">
                          <h4 className="text-xs uppercase font-extrabold text-gray-400 tracking-wider">Main Details Overview</h4>
                          <p className="text-xs text-gray-600 leading-relaxed whitespace-pre-line">{formData.description || "No overview narrative details typed."}</p>
                        </div>

                        {/* Route destinations bubbles */}
                        {formData.destinations && formData.destinations.length > 0 && (
                          <div className="space-y-2">
                            <h4 className="text-xs uppercase font-extrabold text-gray-400 tracking-wider">Destinations Map Plan</h4>
                            <div className="flex flex-wrap gap-2 pt-1">
                              {formData.destinations.map((dest, i) => (
                                <div key={i} className="bg-slate-50 border border-gray-200 px-3 py-1.5 rounded-xl text-xs flex items-center gap-1.5">
                                  <span className="font-extrabold text-[#16a34a] font-mono">#{i + 1}</span>
                                  <span className="font-bold text-gray-800">{dest.name || "Default Place"}</span>
                                  {dest.duration && <span className="text-[10px] text-gray-400">• {dest.duration}</span>}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="space-y-4 bg-gray-50/50 border border-gray-200 p-5 rounded-2xl self-start">
                        <h4 className="text-xs font-black text-gray-800 uppercase tracking-widest border-b border-gray-250 pb-2">Deal Information</h4>
                        
                        <div className="space-y-3 text-xs">
                          <div className="flex justify-between items-center">
                            <span className="text-gray-500">Base Adult Price:</span>
                            <span className="font-bold text-gray-800">₹{formData.price_adult.toLocaleString()}</span>
                          </div>
                          <div className="flex justify-between items-center text-[11px] text-gray-450">
                            <span>Child (2-12 years):</span>
                            <span>₹{formData.price_child.toLocaleString()}</span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-gray-500">Govt Taxes / GST:</span>
                            <span className="font-semibold text-gray-700">₹{formData.taxes.toLocaleString()}</span>
                          </div>
                          {formData.discount > 0 && (
                            <div className="flex justify-between items-center text-emerald-600 font-semibold bg-emerald-50 px-2 py-0.5 rounded">
                              <span>Promo Saving:</span>
                              <span>- ₹{formData.discount.toLocaleString()}</span>
                            </div>
                          )}
                          <div className="pt-2.5 border-t border-gray-200 flex justify-between items-end">
                            <span className="font-bold text-gray-700 select-none">Total Price:</span>
                            <span className="text-xl font-black text-[#16a34a]">
                              ₹{(formData.price_adult + formData.taxes + formData.additional_fees - formData.discount).toLocaleString()}
                            </span>
                          </div>
                          <div className="pt-2 text-[10px] text-gray-400 text-center">
                            Seat capacity: {formData.max_capacity} seats limits.
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Day list itinerary preview */}
                    {formData.itinerary && formData.itinerary.length > 0 && (
                      <div className="space-y-4 pt-4 border-t border-gray-150">
                        <h4 className="text-xs uppercase font-extrabold text-gray-400 tracking-wider">Detailed Day Schedules</h4>
                        <div className="space-y-3">
                          {formData.itinerary.map((day, i) => (
                            <div key={i} className="flex gap-4 items-start text-xs">
                              <span className="h-7 w-7 rounded-full bg-green-50 border border-[#16a34a]/30 text-[#16a34a] font-extrabold flex items-center justify-center shrink-0">
                                D{day.day_number}
                              </span>
                              <div className="space-y-1">
                                <h5 className="font-extrabold text-gray-800 text-sm">{day.title}</h5>
                                <p className="text-gray-500 leading-relaxed text-xs">{day.description}</p>
                                {day.meals && day.meals.length > 0 && (
                                  <div className="text-[10px] font-bold text-gray-400">
                                    Meals: <span className="text-gray-650">{day.meals.join(", ")}</span>
                                  </div>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Stepper buttons controls footer logic */}
            <div className="flex justify-between items-center pt-8 border-t border-gray-200 mt-6 flex-wrap gap-4 font-inter">
              <button
                type="button"
                onClick={prevStep}
                disabled={currentStep === 1}
                className="px-5 py-2.5 bg-white hover:bg-gray-50 disabled:opacity-30 border border-gray-300 text-gray-700 font-extrabold text-xs md:text-sm rounded-xl transition-all uppercase tracking-wide flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" /> Back
              </button>

              {currentStep < stepCount ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleSavePackage("draft")}
                    className="px-4 py-2.5 bg-white hover:bg-gray-50 text-gray-700 border border-gray-300 font-extrabold text-xs md:text-sm rounded-xl transition-all uppercase tracking-wide cursor-pointer"
                  >
                    Save Draft
                  </button>
                  <button
                    type="button"
                    onClick={nextStep}
                    className="px-5 py-2.5 bg-[#16a34a] hover:bg-[#15803d] text-white font-extrabold text-xs md:text-sm rounded-xl transition-all shadow-md shadow-green-600/10 uppercase tracking-wider flex items-center gap-1.5 cursor-pointer"
                  >
                    Continue <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleSavePackage("draft")}
                    className="px-5 py-2.5 bg-gray-50 hover:bg-gray-100 text-gray-700 border border-gray-305 font-bold text-xs md:text-sm rounded-xl transition-all uppercase tracking-wide cursor-pointer"
                  >
                    Save Draft
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSavePackage("published")}
                    className="px-6 py-2.5 bg-[#16a34a] hover:bg-[#15803d] text-white font-black text-xs md:text-sm rounded-xl transition-all shadow-lg shadow-green-600/20 uppercase tracking-widest flex items-center gap-1.5 cursor-pointer"
                  >
                    <Save className="h-4.5 w-4.5" /> Publish & Launch
                  </button>
                </div>
              )}
            </div>

          </form>
        </div>
      </div>
    </AdminLayout>
  );
}
