import { useState, useEffect, useRef, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { useJsApiLoader } from "@react-google-maps/api";
import { GOOGLE_MAPS_LOADER_OPTIONS } from "@/lib/googleMapsConfig";
import {
  MapPin,
  DollarSign,
  Clock,
  Star,
  Cloud,
  Calendar,
  Loader2,
  Sparkles,
  ArrowRight,
  Car,
  Hotel,
  UtensilsCrossed,
  Ticket,
  Info,
  Phone,
  Image as ImageIcon,
  Crosshair,
  Search,
  Plus,
  Navigation as NavigationIcon
} from "lucide-react";
import { useGeolocation } from "@/hooks/useGeolocation";
import { useNavigate } from "react-router-dom";
import { destinationSuggestions } from "@/lib/api";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import { useAuth } from "@/contexts/AuthContext";
import DestinationDiorama from "@/components/3d/DestinationDiorama";


export default function DestinationSuggestions() {
  const navigate = useNavigate();
  const [budget, setBudget] = useState([30000]);
  const [origin, setOrigin] = useState("");
  const [destinations, setDestinations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadingMsg, setLoadingMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [mode, setMode] = useState("car");
  const [budgetType, setBudgetType] = useState("balanced");
  const [days, setDays] = useState(2);
  const [preferredArea, setPreferredArea] = useState("any");
  const [stopLocation, setStopLocation] = useState("");

  const { currentUser } = useAuth();

  useEffect(() => {
    if (currentUser) {
      if (currentUser.city && !origin) {
        setOrigin(currentUser.city);
      }
      if (currentUser.travel_style) {
        const style = currentUser.travel_style;
        if (style === 'Budget') setBudgetType('budget');
        if (style === 'Balanced') setBudgetType('balanced');
        if (style === 'Comfort') setBudgetType('balanced');
        if (style === 'Luxury') setBudgetType('expensive');
      }
      if (currentUser.favourite_trip_types && currentUser.favourite_trip_types.length > 0 && preferredArea === "any") {
        const type = currentUser.favourite_trip_types[0];
        const lowerType = type.toLowerCase();
        if (lowerType.includes('beach')) {
          setPreferredArea('beach');
        } else if (lowerType.includes('mountain')) {
          setPreferredArea('mountain');
        } else if (lowerType.includes('wildlife')) {
          setPreferredArea('wildlife');
        }
      }
      if (currentUser.preferred_travel_modes && currentUser.preferred_travel_modes.length > 0) {
        const firstMode = currentUser.preferred_travel_modes[0];
        const modeMap = {
          'Car': 'car',
          'Bike': 'motorcycle',
          'Bus': 'bus',
          'Train': 'train',
          'Flight': 'flight',
          'EV': 'car',
          'Public Transport': 'bus'
        };
        const mappedMode = modeMap[firstMode];
        if (mappedMode) setMode(mappedMode);
      }
    }
  }, [currentUser, origin, preferredArea]);

  // Autocomplete state
  const [originSuggestions, setOriginSuggestions] = useState([]);
  const [stopSuggestions, setStopSuggestions] = useState([]);
  const [showOriginDropdown, setShowOriginDropdown] = useState(false);
  const [showStopDropdown, setShowStopDropdown] = useState(false);
  const originRef = useRef(null);
  const stopRef = useRef(null);
  const autocompleteService = useRef(null);

  // Close dropdowns on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (originRef.current && !originRef.current.contains(e.target)) setShowOriginDropdown(false);
      if (stopRef.current && !stopRef.current.contains(e.target)) setShowStopDropdown(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Initialize autocomplete service once Maps API is loaded
  const getAutocompleteService = useCallback(() => {
    if (!autocompleteService.current && window.google?.maps?.places) {
      autocompleteService.current = new window.google.maps.places.AutocompleteService();
    }
    return autocompleteService.current;
  }, []);

  const fetchSuggestions = useCallback((value, setSuggestions) => {
    if (!value.trim() || value.length < 2) { setSuggestions([]); return; }
    const service = getAutocompleteService();
    if (!service) return;
    service.getPlacePredictions(
      { input: value, componentRestrictions: { country: 'in' } },
      (predictions, status) => {
        if (status === window.google.maps.places.PlacesServiceStatus.OK && predictions) {
          setSuggestions(predictions.slice(0, 6));
        } else {
          setSuggestions([]);
        }
      }
    );
  }, [getAutocompleteService]);

  // Dialog state
  const [selectedPlaceId, setSelectedPlaceId] = useState(null);
  const [placeDetails, setPlaceDetails] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const { location: userLocation, startTracking } = useGeolocation();

  useEffect(() => {
    startTracking();
  }, [startTracking]);

  const { isLoaded } = useJsApiLoader(GOOGLE_MAPS_LOADER_OPTIONS);

  const FUEL_COST_PER_KM = {
    car: 7.5,
    bus: 2.5,
    train: 1.5,
    motorcycle: 3.0,
    flight: 12.0
  };

  const SPEED_KMH = {
    car: 60,
    bus: 45,
    train: 55,
    motorcycle: 50,
    flight: 500
  };

  const EXPENSE_MULT = {
    budget: 0.6,
    balanced: 1.0,
    expensive: 2.2
  };

  const handleSearch = async () => {
    if (!origin.trim()) return;
    setLoading(true);
    setLoadingMsg("Finding your location...");
    setErrorMsg("");
    setDestinations([]);

    if (!isLoaded || !window.google) {
      setErrorMsg("Google Maps API is not loaded. Please wait a moment and try again.");
      setLoading(false);
      setLoadingMsg("");
      return;
    }

    // 1. Get Origin Coords
    const getOriginCoords = () => {
      return new Promise((resolve, reject) => {
        if (origin === "My Location" && userLocation) {
          resolve(new window.google.maps.LatLng(userLocation.lat, userLocation.lng));
          return;
        }

        const geocoder = new window.google.maps.Geocoder();
        const options = { address: origin };

        geocoder.geocode(options, (geoResults, geoStatus) => {
          if (geoStatus === "OK" && geoResults[0]) {
            resolve(geoResults[0].geometry.location);
          } else {
            reject("Could not find your origin location. Please check the name and try again.");
          }
        });
      });
    };

    try {
      const originLoc = await getOriginCoords();
      setLoadingMsg("Discovering destinations...");

      // 1.5 Get Stopover Coords (Optional)
      let stopLoc = null;
      if (stopLocation.trim()) {
        const geocoder = new window.google.maps.Geocoder();
        const stopRes = await new Promise((resolve) => {
          geocoder.geocode({ address: stopLocation }, (res, status) => resolve({ res, status }));
        });
        if (stopRes.status === "OK" && stopRes.res[0]) {
          stopLoc = stopRes.res[0].geometry.location;
        }
      }

      // 2. Search for Destinations using nearbySearch (much faster than textSearch)
      const service = new window.google.maps.places.PlacesService(document.createElement('div'));
      const searchCenter = stopLoc || originLoc;

      // Map preferred area to place types for nearbySearch
      const TYPE_MAP = {
        beach: 'natural_feature',
        mountain: 'natural_feature',
        wildlife: 'park',
        any: 'tourist_attraction'
      };
      const placeType = TYPE_MAP[preferredArea] || 'tourist_attraction';

      // Use nearbySearch — significantly faster than textSearch
      const nearbyRequest = {
        location: searchCenter,
        radius: 200000, // 200km radius
        type: placeType,
        rankBy: window.google.maps.places.RankBy !== undefined ? undefined : undefined,
      };

      // Wrap in Promise with 10-second timeout
      const results = await new Promise((resolve, reject) => {
        const timer = setTimeout(
          () => reject("Search timed out. Please check your internet connection or API key."),
          10000
        );
        service.nearbySearch(nearbyRequest, (res, status) => {
          clearTimeout(timer);
          if (status === window.google.maps.places.PlacesServiceStatus.OK && res && res.length > 0) {
            resolve(res);
          } else if (status === window.google.maps.places.PlacesServiceStatus.ZERO_RESULTS) {
            // Fallback to broader search
            const fallbackRequest = {
              location: searchCenter,
              radius: 300000,
              type: 'point_of_interest',
            };
            const fallbackTimer = setTimeout(
              () => reject("Search timed out on fallback."),
              8000
            );
            service.nearbySearch(fallbackRequest, (res2, status2) => {
              clearTimeout(fallbackTimer);
              if (status2 === window.google.maps.places.PlacesServiceStatus.OK && res2 && res2.length > 0) {
                resolve(res2);
              } else {
                reject(`No destinations found near "${origin}". Try a different location.`);
              }
            });
          } else {
            reject(`Search failed (${status}). Please check your internet connection.`);
          }
        });
      });

      setLoadingMsg("Calculating costs...");
      const userBudget = budget[0] || 30000;

      const processedDests = results
        .map(p => {
          const destLoc = p.geometry.location;

          let roadDist = 0;
          if (stopLoc) {
            const d1 = window.google.maps.geometry.spherical.computeDistanceBetween(originLoc, stopLoc);
            const d2 = window.google.maps.geometry.spherical.computeDistanceBetween(stopLoc, destLoc);
            roadDist = ((d1 + d2) / 1000) * 1.25;
          } else {
            const d = window.google.maps.geometry.spherical.computeDistanceBetween(originLoc, destLoc);
            roadDist = (d / 1000) * 1.25;
          }

          if (roadDist < 1) roadDist = 1;

          const travelCost = Math.round(roadDist * (FUEL_COST_PER_KM[mode] || 7.5));
          const baseLocal = 3500;
          const localExpenses = Math.round(baseLocal * (EXPENSE_MULT[budgetType] || 1.0) * days);
          const activities = Math.round(localExpenses * 0.3);
          const totalCost = travelCost + localExpenses + activities;
          const remaining = userBudget - totalCost;

          let classification = "Within budget";
          if (totalCost > userBudget * 1.2) classification = "Over budget";
          else if (totalCost > userBudget) classification = "Slightly expensive";

          let travelTimeMin = Math.round((roadDist / (SPEED_KMH[mode] || 60)) * 60);
          if (travelTimeMin < 5) travelTimeMin = 5;

          let score = 0;
          if (classification === "Within budget") score += 100;
          else if (classification === "Slightly expensive") score += 50;
          score += (p.rating || 3.0) * 10;
          score += (p.user_ratings_total || 0) / 1000;
          score -= (travelTimeMin / 60);

          return {
            id: p.place_id,
            googlePlaceId: p.place_id,
            name: p.name,
            address: p.formatted_address || p.vicinity,
            rating: p.rating || "N/A",
            user_ratings_total: p.user_ratings_total || 0,
            photoUrl: p.photos && p.photos.length > 0 ? p.photos[0].getUrl({ maxWidth: 800 }) : null,
            distance_km: roadDist,
            travel_cost: travelCost,
            local_expenses: localExpenses + activities,
            total_cost: totalCost,
            remaining_budget: remaining,
            status: classification,
            travel_time_str: `${Math.floor(travelTimeMin / 60)}h ${travelTimeMin % 60}m`,
            best_transport: mode.charAt(0).toUpperCase() + mode.slice(1),
            score: score,
            types: p.types || [],
            description: p.formatted_address,
            geometry: p.geometry
          };
        })
        .filter(dest => origin === "My Location" ? dest.distance_km < 1000 : true)
        .sort((a, b) => b.score - a.score)
        .slice(0, 15);

      setDestinations(processedDests);
      if (processedDests.length === 0) {
        setErrorMsg("No destinations found. Try a different location or broader search.");
      }
    } catch (err) {
      console.error("Search error:", err);
      setErrorMsg(typeof err === "string" ? err : "Failed to fetch suggestions. Please try again.");
    } finally {
      setLoading(false);
      setLoadingMsg("");
    }
  };

  const fetchPlaceDetails = (placeId) => {
    setSelectedPlaceId(placeId);
    setDetailsLoading(true);
    setPlaceDetails(null);

    const dest = destinations.find(d => d.id === placeId);
    if (!isLoaded || !window.google) return;

    const service = new window.google.maps.places.PlacesService(document.createElement('div'));
    const request = {
      placeId: placeId,
      fields: ['name', 'geometry', 'formatted_address', 'formatted_phone_number', 'opening_hours', 'reviews', 'photos', 'rating', 'user_ratings_total', 'types', 'url']
    };

    service.getDetails(request, (place, status) => {
      if (status === window.google.maps.places.PlacesServiceStatus.OK && place) {
        // Extracting potential entry fee from summary or reviews (API-based extraction)
        const textToAnalyze = `${place.editorial_summary?.overview || ''} ${place.reviews?.map(r => r.text).join(' ') || ''}`;
        const priceRegex = /(?:entry|ticket|fee|price)\s*(?:is|of)?\s*(?:₹|Rs\.?|INR|\$)\s*(\d+(?:\s*-\s*\d+)?)/i;
        const match = textToAnalyze.match(priceRegex);
        const extractedFee = match ? match[1] : null;

        setPlaceDetails({
          ...place,
          isLocal: true,
          extracted_entry_fee: extractedFee,
          summary: `Optimized destination discovered via Google Maps API for your ${budgetType} travel plan.`
        });
      }
      setDetailsLoading(false);
    });
  };

return (
  <div className="relative min-h-screen overflow-x-hidden font-sans selection:bg-emerald-500/20" data-testid="destination-suggestions-page">
    
    {/* --- SOFT LIGHT PASTEL TRAVEL-THEMED BACKGROUND --- */}
    <div className="fixed inset-0 -z-10 bg-[#F3F8F1]">
      {/* Very soft pale green aura */}
      <div className="absolute -top-[15%] left-[10%] w-[65%] h-[55%] bg-[#EAF4E5] rounded-full blur-[140px] opacity-70 pointer-events-none" />
      {/* Subtle light mint tone */}
      <div className="absolute top-[35%] -right-[10%] w-[55%] h-[60%] bg-[#F5FAF3] rounded-full blur-[160px] opacity-70 pointer-events-none" />
      {/* Warm cream / sandal tint */}
      <div className="absolute -bottom-[10%] left-[20%] w-[60%] h-[50%] bg-[#FBF8F1] rounded-full blur-[150px] opacity-60 pointer-events-none" />
    </div>

    {/* --- CONTENT WRAPPER --- */}
    <div className="max-w-6xl mx-auto px-4 md:px-6 pt-32 md:pt-56 pb-16 relative z-10">
      
      {/* --- HEADER SECTION --- */}
      <div className="text-center mb-8 md:mb-12 animate-in fade-in slide-in-from-top-6 duration-700">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-900/5 backdrop-blur-md border border-emerald-700/15 text-emerald-800 text-[9px] md:text-[10px] font-bold uppercase tracking-[0.2em] mb-6 shadow-sm hover:bg-emerald-900/10 transition-colors">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-600"></span>
          </span>
          Next-Gen Travel Engine
        </div>

        <h1 className="text-5xl md:text-8xl font-black text-slate-900 tracking-tighter mb-4 leading-tight">
          Explore <br className="hidden md:block"/>
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 via-teal-600 to-slate-900">
            Limitless.
          </span>
        </h1>
        <p className="text-slate-600 font-medium tracking-wide text-base md:text-lg max-w-xl mx-auto px-4 mb-2">
          Intelligent destination scouting powered by your budget and vibe.
        </p>

        {/* 3D Miniature Destination Diorama Centerpiece */}
        <div className="my-2 md:my-4 flex justify-center items-center">
          <DestinationDiorama className="w-64 h-56 sm:w-72 sm:h-64 md:w-80 md:h-72" />
        </div>
      </div>

      {/* --- GLASSMORPHIC SEARCH UNIT --- */}
      <div className="max-w-5xl mx-auto mb-12 md:mb-20 animate-in fade-in slide-in-from-bottom-6 duration-700 delay-150 fill-mode-backwards" data-testid="budget-search-card">
        <div className="bg-white/70 backdrop-blur-2xl rounded-[2rem] md:rounded-[3rem] p-1.5 md:p-2 border border-slate-200/80 shadow-[0_20px_50px_-12px_rgba(15,23,42,0.08),0_0_0_1px_rgba(255,255,255,0.9)] hover:shadow-[0_30px_70px_-15px_rgba(15,23,42,0.12)] transition-shadow duration-500">
          <div className="bg-white/90 backdrop-blur-md rounded-[1.8rem] md:rounded-[2.8rem] overflow-hidden shadow-sm">
            
            {/* Input Row */}
            <div className="grid grid-cols-1 md:grid-cols-2 border-b border-emerald-100">
              {/* Starting Point with Autocomplete */}
              <div className="p-6 md:p-8 space-y-3 border-b md:border-b-0 md:border-r border-emerald-100 hover:bg-white/50 transition-colors" ref={originRef}>
                <label className="text-[10px] font-black text-emerald-600 uppercase tracking-widest ml-1">Starting Point</label>
                <div className="relative">
                  <Input
                    data-testid="dest-origin-input"
                    placeholder="Where are you now?"
                    value={origin}
                    onChange={(e) => {
                      setOrigin(e.target.value);
                      setShowOriginDropdown(true);
                      fetchSuggestions(e.target.value, setOriginSuggestions);
                    }}
                    onFocus={() => { if (origin.length >= 2) setShowOriginDropdown(true); }}
                    className="border-none bg-transparent h-10 md:h-12 p-0 text-xl md:text-2xl font-bold text-slate-900 placeholder:text-slate-300 focus-visible:ring-0 pr-12"
                    onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                    autoComplete="off"
                  />
                  <button
                    type="button"
                    onClick={() => { setOrigin("My Location"); setShowOriginDropdown(false); setOriginSuggestions([]); }}
                    className="absolute right-0 top-1/2 -translate-y-1/2 p-2 md:p-2.5 bg-emerald-500 rounded-xl md:rounded-2xl hover:bg-emerald-600 text-white transition-all shadow-lg hover:scale-105 active:scale-95"
                    title="Use my current location"
                  >
                    <Crosshair size={18} />
                  </button>

                  {/* Origin Suggestions Dropdown */}
                  {showOriginDropdown && originSuggestions.length > 0 && (
                    <div className="absolute left-0 right-0 top-full mt-2 z-50 bg-white rounded-2xl shadow-2xl border border-emerald-100 overflow-hidden">
                      {originSuggestions.map((s) => (
                        <button
                          key={s.place_id}
                          type="button"
                          className="w-full text-left px-4 py-3 flex items-center gap-3 hover:bg-emerald-50 transition-colors group border-b border-slate-50 last:border-none"
                          onMouseDown={() => {
                            setOrigin(s.description);
                            setOriginSuggestions([]);
                            setShowOriginDropdown(false);
                          }}
                        >
                          <MapPin size={14} className="text-emerald-400 shrink-0 group-hover:text-emerald-600" />
                          <div className="overflow-hidden">
                            <p className="text-sm font-bold text-slate-800 truncate">{s.structured_formatting?.main_text || s.description}</p>
                            {s.structured_formatting?.secondary_text && (
                              <p className="text-[11px] text-slate-400 truncate">{s.structured_formatting.secondary_text}</p>
                            )}
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Optional Stop with Autocomplete */}
              <div className="p-6 md:p-8 space-y-3 bg-slate-50/50" ref={stopRef}>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Optional Stop</label>
                <div className="relative">
                  <Input
                    placeholder="Anywhere in between?"
                    value={stopLocation}
                    onChange={(e) => {
                      setStopLocation(e.target.value);
                      setShowStopDropdown(true);
                      fetchSuggestions(e.target.value, setStopSuggestions);
                    }}
                    onFocus={() => { if (stopLocation.length >= 2) setShowStopDropdown(true); }}
                    className="border-none bg-transparent h-10 md:h-12 p-0 text-xl md:text-2xl font-bold text-slate-900 placeholder:text-slate-300 focus-visible:ring-0"
                    autoComplete="off"
                  />

                  {/* Stop Suggestions Dropdown */}
                  {showStopDropdown && stopSuggestions.length > 0 && (
                    <div className="absolute left-0 right-0 top-full mt-2 z-50 bg-white rounded-2xl shadow-2xl border border-emerald-100 overflow-hidden">
                      {stopSuggestions.map((s) => (
                        <button
                          key={s.place_id}
                          type="button"
                          className="w-full text-left px-4 py-3 flex items-center gap-3 hover:bg-emerald-50 transition-colors group border-b border-slate-50 last:border-none"
                          onMouseDown={() => {
                            setStopLocation(s.description);
                            setStopSuggestions([]);
                            setShowStopDropdown(false);
                          }}
                        >
                          <MapPin size={14} className="text-slate-400 shrink-0 group-hover:text-emerald-500" />
                          <div className="overflow-hidden">
                            <p className="text-sm font-bold text-slate-800 truncate">{s.structured_formatting?.main_text || s.description}</p>
                            {s.structured_formatting?.secondary_text && (
                              <p className="text-[11px] text-slate-400 truncate">{s.structured_formatting.secondary_text}</p>
                            )}
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Controls Hub */}
            <div className="p-6 md:p-12 grid grid-cols-1 lg:grid-cols-3 gap-8 md:gap-12 items-center">
              
              {/* Sliders */}
              <div className="order-2 lg:order-1 space-y-8">
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold text-slate-500 uppercase">Max Budget</span>
                    <span className="text-xl md:text-2xl font-black text-emerald-700">₹{budget[0].toLocaleString()}</span>
                  </div>
                  <Slider value={budget} onValueChange={setBudget} min={5000} max={200000} step={5000} className="accent-emerald-600" />
                </div>
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold text-slate-500 uppercase">Trip Duration</span>
                    <span className="text-xl md:text-2xl font-black text-emerald-700">{days} Days</span>
                  </div>
                  <Slider value={[days]} onValueChange={(v) => setDays(v[0])} min={1} max={15} step={1} />
                </div>
              </div>

              {/* ACTION BUTTON */}
              <div className="order-1 lg:order-2 flex justify-center">
                <div className="flex flex-col items-center gap-3">
                  <button
                    onClick={handleSearch}
                    disabled={loading || !origin.trim()}
                    className="h-32 w-32 md:h-40 md:w-40 rounded-full bg-gradient-to-br from-emerald-500 via-emerald-600 to-teal-600 text-white shadow-[0_20px_50px_rgba(16,185,129,0.30)] hover:scale-105 active:scale-95 transition-all duration-500 border-4 border-white group flex items-center justify-center disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    {loading ? (
                      <Loader2 className="h-8 w-8 md:h-10 md:w-10 animate-spin" />
                    ) : (
                      <div className="flex flex-col items-center">
                        <NavigationIcon className="h-6 w-6 md:h-8 md:w-8 mb-1 md:mb-2 group-hover:rotate-12 transition-transform" />
                        <span className="text-[10px] md:text-xs font-black uppercase tracking-tighter">Search</span>
                      </div>
                    )}
                  </button>
                  {loadingMsg && (
                    <p className="text-xs font-bold text-emerald-600 animate-pulse text-center">{loadingMsg}</p>
                  )}
                </div>
              </div>

              {/* Filters */}
              <div className="order-3 space-y-6">
                <div className="grid grid-cols-1 gap-3">
                  <Select value={mode} onValueChange={setMode}>
                    <SelectTrigger className="rounded-2xl border-slate-200 h-12 font-bold text-slate-700 bg-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="car">Drive (Car)</SelectItem>
                      <SelectItem value="train">Rail (Train)</SelectItem>
                      <SelectItem value="flight">Fly (Flight)</SelectItem>
                    </SelectContent>
                  </Select>
                  <Select value={budgetType} onValueChange={setBudgetType}>
                    <SelectTrigger className="rounded-2xl border-slate-200 h-12 font-bold text-slate-700 bg-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="budget">Value / Budget</SelectItem>
                      <SelectItem value="balanced">Balanced</SelectItem>
                      <SelectItem value="expensive">Luxury / Premium</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex flex-wrap gap-2 justify-center lg:justify-start">
                  {['beach', 'mountain', 'wildlife', 'any'].map((area) => (
                    <button
                      key={area}
                      onClick={() => setPreferredArea(area)}
                      className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase transition-all duration-200 hover:-translate-y-0.5 active:scale-95 ${
                        preferredArea === area 
                        ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/30' 
                        : 'bg-white text-slate-400 border border-slate-100 hover:border-emerald-200 hover:text-slate-600'
                      }`}
                    >
                      {area}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* --- ERROR MESSAGE --- */}
      {errorMsg && (
        <div className="max-w-5xl mx-auto mb-8 px-4 py-4 rounded-2xl bg-red-50/90 border border-red-200 text-red-700 font-bold text-sm text-center backdrop-blur-md shadow-lg">
          ⚠️ {errorMsg}
        </div>
      )}

      {/* --- RESULTS FEED --- */}
      {destinations.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8 animate-in fade-in slide-in-from-bottom-8 duration-700">
          {destinations.map((dest, i) => (
            <div
              key={dest.id}
              className="group bg-white rounded-[2rem] md:rounded-[2.5rem] border border-slate-200/80 shadow-[0_12px_36px_-8px_rgba(15,23,42,0.08)] overflow-hidden hover:-translate-y-2 hover:shadow-[0_24px_50px_-10px_rgba(15,23,42,0.14)] hover:border-emerald-500/30 transition-all duration-300 animate-in fade-in slide-in-from-bottom-4 duration-500"
              style={{ animationDelay: `${i * 60}ms`, animationFillMode: "backwards" }}
            >
              <div className="relative h-48 md:h-60 overflow-hidden">
                <img 
                  src={dest.photoUrl || "https://images.unsplash.com/photo-1507525428034-b723cf961d3e"} 
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                  alt={dest.name}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                <div className="absolute bottom-5 left-6">
                  <h3 className="text-xl md:text-2xl font-black text-white tracking-tighter drop-shadow">{dest.name}</h3>
                  <div className="flex items-center gap-2 text-cyan-300">
                    <Star className="h-3 w-3 fill-current" />
                    <span className="text-xs font-bold">{dest.rating} Rating</span>
                  </div>
                </div>
              </div>

              <div className="p-6 space-y-6">
                <div className="flex justify-between items-center">
                  <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Est. Trip Cost</p>
                    <p className="text-2xl md:text-3xl font-black text-emerald-700 italic">₹{dest.total_cost.toLocaleString()}</p>
                  </div>
                  <Badge className="bg-orange-100 text-orange-600 hover:bg-orange-100 border-none px-3 py-1 rounded-lg font-bold text-[10px] uppercase shadow-sm">
                    {dest.status}
                  </Badge>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-slate-50 p-3 rounded-2xl flex items-center gap-2 md:gap-3 border border-slate-100 hover:bg-slate-100/70 transition-colors">
                    <Clock className="h-4 w-4 text-emerald-500 shrink-0" />
                    <span className="text-[11px] md:text-xs font-bold text-slate-600 truncate">{dest.travel_time_str}</span>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-2xl flex items-center gap-2 md:gap-3 border border-slate-100 hover:bg-slate-100/70 transition-colors">
                    <Car className="h-4 w-4 text-emerald-500 shrink-0" />
                    <span className="text-[11px] md:text-xs font-bold text-slate-600 truncate">₹{dest.travel_cost}</span>
                  </div>
                </div>

                <div className="flex gap-2">
                  <Button 
                    className="flex-1 h-12 md:h-14 rounded-2xl bg-[#0a192f] hover:bg-emerald-600 active:scale-[0.98] text-white font-black uppercase tracking-widest transition-all shadow-md hover:shadow-lg hover:-translate-y-0.5"
                    onClick={() => navigate(`/routes?origin=${origin}&destination=${dest.name}`)}
                  >
                    View Routes
                  </Button>
                  <Button
                    variant="outline"
                    className="w-12 md:w-14 h-12 md:h-14 rounded-2xl border-2 border-slate-200 bg-white text-slate-600 hover:border-emerald-600 hover:text-emerald-600 hover:bg-emerald-50 active:scale-95 transition-all shrink-0 hover:-translate-y-0.5"
                    onClick={() => fetchPlaceDetails(dest.id)}
                  >
                    <Info size={20} />
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
      
      {/* --- PLACE DETAILS DIALOG (REVIEWS) --- */}
      <Dialog open={!!selectedPlaceId} onOpenChange={(open) => { if (!open) { setSelectedPlaceId(null); setPlaceDetails(null); } }}>
        <DialogContent className="max-w-2xl bg-white/95 backdrop-blur-2xl rounded-[2rem] border-white/50 max-h-[80vh] overflow-y-auto">
          {detailsLoading ? (
            <div className="flex justify-center items-center h-40">
              <Loader2 className="animate-spin text-emerald-600 h-8 w-8" />
            </div>
          ) : placeDetails ? (
            <div className="space-y-6">
              <DialogHeader>
                <DialogTitle className="text-2xl font-black text-slate-900">{placeDetails.name}</DialogTitle>
                <DialogDescription className="text-slate-500 font-medium">{placeDetails.formatted_address}</DialogDescription>
              </DialogHeader>
              
              {placeDetails.photos && placeDetails.photos.length > 0 && (
                <div className="w-full h-56 md:h-64 rounded-2xl overflow-hidden shadow-lg border border-slate-100">
                  <img src={placeDetails.photos[0].getUrl({ maxWidth: 800 })} className="w-full h-full object-cover" alt={placeDetails.name} />
                </div>
              )}
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                 {placeDetails.rating && (
                   <div className="flex items-center gap-3 p-4 bg-emerald-50/50 rounded-2xl border border-emerald-100">
                      <div className="bg-white p-2 rounded-xl shadow-sm">
                        <Star className="text-orange-500 fill-orange-500" size={20} />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Rating</p>
                        <p className="font-black text-emerald-900">{placeDetails.rating} <span className="text-sm font-semibold text-slate-500">({placeDetails.user_ratings_total} reviews)</span></p>
                      </div>
                   </div>
                 )}
                 {placeDetails.formatted_phone_number && (
                   <div className="flex items-center gap-3 p-4 bg-emerald-50/50 rounded-2xl border border-emerald-100">
                      <div className="bg-white p-2 rounded-xl shadow-sm">
                        <Phone className="text-emerald-500" size={20} />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Contact</p>
                        <p className="font-black text-emerald-900 text-sm">{placeDetails.formatted_phone_number}</p>
                      </div>
                   </div>
                 )}
              </div>

              {placeDetails.reviews && placeDetails.reviews.length > 0 && (
                <div className="space-y-4 pt-4 border-t border-slate-100">
                  <h4 className="font-black text-lg text-slate-800">Top Reviews</h4>
                  <div className="space-y-3">
                    {placeDetails.reviews.slice(0, 4).map((review, idx) => (
                      <div key={idx} className="p-4 bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
                        <div className="flex items-center gap-3 mb-3">
                           <img src={review.profile_photo_url} alt="author" className="w-8 h-8 rounded-full shadow-sm" />
                           <span className="font-bold text-xs text-slate-700">{review.author_name}</span>
                           <span className="text-orange-500 text-xs ml-auto font-bold bg-orange-50 px-2 py-1 rounded-md flex items-center gap-1">
                             <Star size={12} className="fill-orange-500" /> {review.rating}
                           </span>
                        </div>
                        <p className="text-sm text-slate-600 line-clamp-3 leading-relaxed">{review.text}</p>
                        <span className="text-[10px] text-slate-400 font-medium mt-2 block">{review.relative_time_description}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  </div>
);
}
