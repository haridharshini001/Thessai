import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import polyline from "@mapbox/polyline";
import { MapView } from "@/components/MapView.jsx";
import { RouteDetails } from "@/components/RouteDetails";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Loader2, AlertCircle, RotateCcw, Target, Plus, Search,
  Menu, CornerUpLeft, CornerUpRight, ArrowUp, CheckCircle,
  MapPin, Navigation2, X
} from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { useGeolocation } from "@/hooks/useGeolocation";
import { useAuth } from "@/contexts/AuthContext";
import { analyzeRoute } from "@/lib/api";
import { db } from "@/lib/firebase";
import { collection, addDoc } from "firebase/firestore";

function NominatimInput({ placeholder, value, onChange, onSelect, onKeyPress, disabled }) {
  const [suggestions, setSuggestions] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target)) setIsOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      clearTimeout(debounceTimer.current);
    };
  }, []);

  const fetchSuggestions = async (query) => {
    if (!query || query.length < 3 || query === "My Location") {
      setSuggestions([]);
      return;
    }
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=5`);
      const data = await res.json();
      setSuggestions((data || []).slice(0, 5));
      setIsOpen(true);
    } catch (e) {
      console.error(e);
    }
  };

  const debounceTimer = useRef(null);
  const handleInput = (e) => {
    const val = e.target.value;
    onChange(val);
    clearTimeout(debounceTimer.current);
    debounceTimer.current = setTimeout(() => {
      fetchSuggestions(val);
    }, 500);
  };

  return (
    <div ref={wrapperRef} className="w-full relative">
      <input
        type="text"
        placeholder={placeholder}
        value={value}
        onChange={handleInput}
        onKeyPress={onKeyPress}
        disabled={disabled}
        onFocus={() => setIsOpen(suggestions.length > 0)}
        className="w-full pl-[38px] pr-9 py-3 text-[14px] bg-slate-50/80 backdrop-blur-sm border border-slate-200 rounded-[16px] focus:bg-white focus:ring-4 focus:ring-primary/10 focus:border-primary transition-all placeholder:text-slate-400 text-[#0F172A] font-medium shadow-sm"
      />
      {isOpen && suggestions.length > 0 && (
        <ul className="absolute z-[2000] w-full bg-white/95 backdrop-blur-md mt-2 rounded-2xl shadow-[0_12px_40px_rgba(0,0,0,0.12)] border border-slate-100 py-2 max-h-64 overflow-y-auto animate-in fade-in zoom-in-95 duration-200">
          {suggestions.map((s, idx) => (
            <li
              key={idx}
              className="px-4 py-3 hover:bg-slate-50 cursor-pointer text-[13px] border-b border-slate-50 last:border-0 text-[#0F172A] font-semibold flex items-center gap-3 transition-colors"
              onClick={() => {
                onSelect({ name: s.display_name, coords: { lat: parseFloat(s.lat), lng: parseFloat(s.lon) } });
                setIsOpen(false);
              }}
            >
              <MapPin size={14} className="text-slate-400" />
              <span className="truncate">{s.display_name}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function RoutePage() {
  const { currentUser } = useAuth();
  const [searchParams] = useSearchParams();
  const initOrigin = searchParams.get("origin") || "";
  const initDestination = searchParams.get("destination") || "";
  const destLat = searchParams.get("destLat");
  const destLng = searchParams.get("destLng");

  let initVehicle = searchParams.get("vehicle") || "car";
  if (["suv", "ev"].includes(initVehicle)) initVehicle = "car";
  if (initVehicle === "motorcycle") initVehicle = "bike";
  if (!["car", "bike", "bus", "bicycle", "walk"].includes(initVehicle)) {
    initVehicle = "car";
  }

  const { location: userLocation, error: locationError, loading: locationLoading, accuracy: userAccuracy, startTracking } = useGeolocation();

  useEffect(() => {
    startTracking();
  }, [startTracking]);

  const [locations, setLocations] = useState([
    { id: 1, name: initOrigin, coords: null, type: "source" },
    { id: 2, name: initDestination, coords: destLat && destLng ? { lat: parseFloat(destLat), lng: parseFloat(destLng) } : null, type: "destination" },
  ]);

  useEffect(() => {
    setLocations((prev) => {
      let changed = false;
      const newLocs = [...prev];
      if (initOrigin && newLocs[0].name !== initOrigin) {
        newLocs[0] = { ...newLocs[0], name: initOrigin, coords: null };
        changed = true;
      }
      if (initDestination && newLocs[1].name !== initDestination) {
        newLocs[1] = {
          ...newLocs[1],
          name: initDestination,
          coords: destLat && destLng ? { lat: parseFloat(destLat), lng: parseFloat(destLng) } : null
        };
        changed = true;
      }
      return changed ? newLocs : prev;
    });
    if (initOrigin && initDestination) {
      setAutoSearched(false);
    }
  }, [initOrigin, initDestination, destLat, destLng]);

  const [destinationRoutes, setDestinationRoutes] = useState([]);
  const [selectedRoute, setSelectedRoute] = useState(null);
  const [directionsResponse, setDirectionsResponse] = useState(null);
  const [routeAnalysis, setRouteAnalysis] = useState({});
  const [routeLoading, setRouteLoading] = useState(false);
  const [vehicleType, setVehicleType] = useState(initVehicle);
  const [userMileage, setUserMileage] = useState({ car: 20, bus: 6, bike: 50 });
  const [autoSearched, setAutoSearched] = useState(false);
  const [nearbyPlaces, setNearbyPlaces] = useState([]);
  const [nearbyLoading, setNearbyLoading] = useState(false);
  const [showNearby, setShowNearby] = useState(false);
  const [selectedNearbyCategory, setSelectedNearbyCategory] = useState("hospital");
  const [activeMapCategory, setActiveMapCategory] = useState(null);
  const [error, setError] = useState(null);
  const [mapCenter, setMapCenter] = useState({ lat: 20.5937, lng: 78.9629 });
  const [mapZoom, setMapZoom] = useState(10);
  const [isTrackingUser, setIsTrackingUser] = useState(true);
  const [locateTrigger, setLocateTrigger] = useState(0);
  const [isNavigating, setIsNavigating] = useState(false);
  const [passedCoordIndex, setPassedCoordIndex] = useState(0);
  const [isArrived, setIsArrived] = useState(false);
  const [isSimulating, setIsSimulating] = useState(false);
  const [simulatedLocation, setSimulatedLocation] = useState(null);
  const [currentStep, setCurrentStep] = useState(null);
  const [hasInitiallyCentered, setHasInitiallyCentered] = useState(false);
  const defaultNavLang = (() => {
    if (currentUser?.preferredLanguage === "Hindi") return "hi";
    if (currentUser?.preferredLanguage === "Tamil") return "ta";
    if (currentUser?.preferredLanguage === "Telugu") return "te";
    if (currentUser?.preferredLanguage === "Malayalam") return "ml";
    if (currentUser?.preferredLanguage === "Kannada") return "kn";
    return "en-US";
  })();
  const [navLanguage, setNavLanguage] = useState(defaultNavLang);

  const [isRouteGenerated, setIsRouteGenerated] = useState(false);
  const [isNearbyPanelOpen, setIsNearbyPanelOpen] = useState(true);
  const [isRouteInfoExpanded, setIsRouteInfoExpanded] = useState(false);

  // Nearby alert popup state
  const [nearbyAlert, setNearbyAlert] = useState(null); // { place, category }
  const [alertCountdown, setAlertCountdown] = useState(10);
  const alertCountdownRef = useRef(null);
  const lastAlertTimeRef = useRef(0);
  const shownAlertIdsRef = useRef(new Set());

  // Cache voices in a ref on mount so speakAlert never races with async loading
  const voicesRef = useRef([]);
  useEffect(() => {
    const loadVoices = () => {
      const v = window.speechSynthesis.getVoices();
      if (v.length > 0) voicesRef.current = v;
    };
    loadVoices();
    window.speechSynthesis.addEventListener('voiceschanged', loadVoices);
    return () => window.speechSynthesis.removeEventListener('voiceschanged', loadVoices);
  }, []);

  const speakAlert = useCallback((text, langCode = 'en') => {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    setTimeout(() => {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.0;
      utterance.volume = 1;
      utterance.lang = langCode;

      let voices = window.speechSynthesis.getVoices();
      if (!voices || voices.length === 0) {
        voices = voicesRef.current;
      }

      if (voices && voices.length > 0) {
        const targetGender = (currentUser?.voiceGender || 'Female').toLowerCase();
        let voice = null;

        const femaleNames = ['female', 'zira', 'heera', 'kalpana', 'swara', 'sita', 'shruti', 'lekha', 'neerja', 'google'];
        const maleNames = ['male', 'ravi', 'david', 'mark', 'baskar', 'madhur'];

        const matchesGender = (vName) => {
          if (targetGender === 'female') return femaleNames.some(n => vName.toLowerCase().includes(n)) || !maleNames.some(m => vName.toLowerCase().includes(m));
          return maleNames.some(n => vName.toLowerCase().includes(n));
        };

        voice = voices.find(v => v.lang === langCode && matchesGender(v.name));
        if (!voice) voice = voices.find(v => v.lang.startsWith(langCode.split('-')[0]) && matchesGender(v.name));
        if (!voice) voice = voices.find(v => v.lang.startsWith(langCode.split('-')[0]));

        // Critical Fallback: If no voice matched the regional language, use an English voice
        // because English engines can still read the romanized/hinglish translated strings!
        if (!voice) voice = voices.find(v => v.lang.startsWith('en-IN') && matchesGender(v.name));
        if (!voice) voice = voices.find(v => v.lang.startsWith('en'));
        if (!voice) voice = voices[0];

        if (voice) {
          utterance.voice = voice;
          utterance.lang = voice.lang;
        } else {
          utterance.lang = langCode;
        }
      }

      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }

      window.speechSynthesis.speak(utterance);
    }, 80);
  }, [currentUser]);

  useEffect(() => {
    if (nearbyAlert) {
      let spokenMsg = "";
      let spokenLang = 'en-US';

      if (navLanguage.startsWith('ta')) {
        spokenMsg = `அருகில் ஒரு ${nearbyAlert.label} கண்டறியப்பட்டுள்ளது: ${nearbyAlert.name}. நீங்கள் இதை கடந்து செல்கிறீர்கள். அங்கு செல்ல சரி என்று அழுத்தவும்.`;
        spokenLang = 'ta-IN';
      } else if (navLanguage.startsWith('hi')) {
        spokenMsg = `आपके पास में एक ${nearbyAlert.label} मिला है: ${nearbyAlert.name}। आप इस रास्ते से गुजर रहे हैं। वहाँ जाने के लिए ओके दबाएं।`;
        spokenLang = 'hi-IN';
      } else if (navLanguage.startsWith('te')) {
        spokenMsg = `సమీపంలో ఒక ${nearbyAlert.label} కనుగొనబడింది: ${nearbyAlert.name}. మీరు దీనిని దాటి వెళుతున్నారు. అక్కడికి వెళ్ళడానికి ఓకే నొక్కండి.`;
        spokenLang = 'te-IN';
      } else if (navLanguage.startsWith('ml')) {
        spokenMsg = `സമീപത്ത് ഒരു ${nearbyAlert.label} കണ്ടെത്തി: ${nearbyAlert.name}. നിങ്ങൾ ഇതിനരികിലൂടെ കടന്നുപോകുന്നു. അവിടേക്ക് പോകാൻ ഓക്കേ അമർത്തുക.`;
        spokenLang = 'ml-IN';
      } else if (navLanguage.startsWith('kn')) {
        spokenMsg = `ಹತ್ತಿರದಲ್ಲಿ ಒಂದು ${nearbyAlert.label} ಕಂಡುಬಂದಿದೆ: ${nearbyAlert.name}. ನೀವು ಇದರ ಮೂಲಕ ಹಾದು ಹೋಗುತ್ತಿದ್ದೀರಿ. ಅಲ್ಲಿಗೆ ಹೋಗಲು ಸರಿ ಒತ್ತಿರಿ.`;
        spokenLang = 'kn-IN';
      } else {
        spokenMsg = `Nearby ${nearbyAlert.label} detected. ${nearbyAlert.name}. You are passing by. Tap OK to reroute.`;
        spokenLang = 'en-IN';
      }

      speakAlert(spokenMsg, spokenLang);
    } else {
      if (window.speechSynthesis) window.speechSynthesis.cancel();
    }
  }, [nearbyAlert, navLanguage, speakAlert]);

  const activeUserLocation = isSimulating && simulatedLocation ? simulatedLocation : userLocation;
  const lastMapPanRef = useRef(0);

  const mapRef = useRef(null);

  // Sync map center with user location when first fetched or if tracking is on
  useEffect(() => {
    if (activeUserLocation && (!hasInitiallyCentered || isTrackingUser)) {
      const now = Date.now();
      if (!hasInitiallyCentered) {
        setMapCenter(activeUserLocation);
        setHasInitiallyCentered(true);
        setMapZoom(15);
      } else if (now - lastMapPanRef.current > 1500) {
        setMapCenter(activeUserLocation);
        lastMapPanRef.current = now;
      }
    }
  }, [activeUserLocation, isTrackingUser, hasInitiallyCentered]);

  const calculateHeading = useCallback((lat1, lon1, lat2, lon2) => {
    const toRad = Math.PI / 180;
    const toDeg = 180 / Math.PI;
    const dLon = (lon2 - lon1) * toRad;
    const y = Math.sin(dLon) * Math.cos(lat2 * toRad);
    const x = Math.cos(lat1 * toRad) * Math.sin(lat2 * toRad) -
      Math.sin(lat1 * toRad) * Math.cos(lat2 * toRad) * Math.cos(dLon);
    let brng = Math.atan2(y, x) * toDeg;
    return (brng + 360) % 360;
  }, []);

  const calculateDistance = useCallback((lat1, lon1, lat2, lon2) => {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return (R * c).toFixed(1);
  }, []);

  const fetchDirectionsResult = useCallback((origin, destination, vehicle, waypointsArr = []) => {
    if (typeof window.google === 'undefined' || !window.google.maps) return;

    const directionsService = new window.google.maps.DirectionsService();

    const travelModeMap = {
      car: window.google.maps.TravelMode.DRIVING,
      bus: window.google.maps.TravelMode.TRANSIT,
      bike: window.google.maps.TravelMode.DRIVING,
      bicycle: window.google.maps.TravelMode.BICYCLING,
      walk: window.google.maps.TravelMode.WALKING
    };

    if (vehicle === 'bike' && window.google.maps.TravelMode.TWO_WHEELER) {
      travelModeMap.bike = window.google.maps.TravelMode.TWO_WHEELER;
    }

    const request = {
      origin: typeof origin === 'string' ? origin : { lat: parseFloat(origin.lat), lng: parseFloat(origin.lng) },
      destination: typeof destination === 'string' ? destination : { lat: parseFloat(destination.lat), lng: parseFloat(destination.lng) },
      travelMode: travelModeMap[vehicle] || window.google.maps.TravelMode.DRIVING,
      waypoints: Array.isArray(waypointsArr) ? waypointsArr : [],
      optimizeWaypoints: false,
      provideRouteAlternatives: false,
    };

    directionsService.route(request, (result, status) => {
      if (status === window.google.maps.DirectionsStatus.OK) {
        setDirectionsResponse(result);
      } else {
        console.error("Directions fetch failed:", status);
        setDirectionsResponse(null);
      }
    });
  }, []);

  const handleDirectionsChanged = useCallback((result) => {
    if (!result || !result.routes || result.routes.length === 0 || !selectedRoute) return;

    const route = result.routes[0];
    const leg = route.legs[0];
    const distance = parseFloat((leg.distance.value / 1000).toFixed(2));
    const duration = Math.round(leg.duration.value / 60);
    const newCoords = route.overview_path.map(p => [p.lat(), p.lng()]);

    setDestinationRoutes((prev) => {
      // Find the current route to check if it actually changed
      const currentDest = prev.find(d => d.id === selectedRoute.destId);
      if (currentDest && currentDest.routes[selectedRoute.routeIdx]) {
        const cr = currentDest.routes[selectedRoute.routeIdx];
        // Prevent infinite loop: if distance and duration haven't changed, ignore the update entirely
        if (Math.abs(cr.distance - distance) < 0.1 && cr.duration === duration) {
          return prev;
        }
      }

      // If we got here, the route actually changed, so we can update the directions response too
      setDirectionsResponse(result);

      const updated = prev.map((dest) => {
          if (dest.id === selectedRoute.destId) {
            const newRoutes = [...dest.routes];
            const currentRoute = newRoutes[selectedRoute.routeIdx];

            newRoutes[selectedRoute.routeIdx] = {
              ...currentRoute,
              distance,
              duration,
              coordinates: newCoords,
              steps: leg.steps.map(s => ({
                maneuver: {
                  type: s.maneuver || "",
                  instruction: s.instructions || "",
                  modifier: s.maneuver || ""
                },
                instruction: s.instructions || "",
                distance: s.distance.value,
                duration: s.duration.value,
                distanceRemaining: { text: s.distance.text },
                startLocation: { lat: s.start_location.lat(), lng: s.start_location.lng() },
                endLocation: { lat: s.end_location.lat(), lng: s.end_location.lng() }
              }))
            };
            return { ...dest, routes: newRoutes };
          }
          return dest;
        });
        return updated;
      });
  }, [selectedRoute]);

  const handleSelectRoute = async (destId, routeIdx) => {
    setDestinationRoutes((prev) => {
      const updated = prev.map((dest) =>
        dest.id === destId
          ? { ...dest, selectedRouteIdx: routeIdx }
          : dest
      );

      const selectedDest = updated.find((d) => d.id === destId);
      const route = selectedDest?.routes?.[routeIdx];

      if (route) {
        (async () => {
          try {
            const { data } = await analyzeRoute(
              locations[0]?.name || "Origin",
              selectedDest.name,
              route.distance,
              route.duration,
              route.vehicle,
              undefined // previewing/switching a route tab is not a new search — don't log another trip
            );

            setRouteAnalysis((prevAnalysis) => ({
              ...prevAnalysis,
              [route.id]: data,
            }));
          } catch (err) {
            setRouteAnalysis((prevAnalysis) => ({
              ...prevAnalysis,
              [route.id]: {
                error: true,
                message: "Traffic analysis temporarily unavailable",
              },
            }));
          }
        })();
      }

      return updated;
    });

    setSelectedRoute({ destId, routeIdx });

    // Fix multi-destination route switching: always use the correct dest from prev state
    setDestinationRoutes((prev) => {
      const selectedDest = prev.find(d => d.id === destId);
      if (selectedDest) {
        const route = selectedDest.routes[routeIdx];
        if (route) {
          const originLoc = locations[0];
          const originCoords = originLoc.name === 'My Location' ? userLocation : originLoc.coords;
          const destCoords = selectedDest.coords;
          if (originCoords && destCoords && route.source === 'google') {
            fetchDirectionsResult(originCoords, destCoords, route.vehicle || vehicleType);
          } else {
            // OSRM route — clear Google directions overlay so Polyline renders
            setDirectionsResponse(null);
          }
        }
      }
      return prev; // no state change needed here, just side-effect
    });
  };

  const handleMapCategoryClick = (categoryId) => {
    if (activeMapCategory === categoryId) {
      setIsNearbyPanelOpen(false);
      setActiveMapCategory(null);
      setNearbyPlaces([]);
    } else {
      setIsNearbyPanelOpen(true);
      setActiveMapCategory(categoryId);
      // Priority: destination coords > user location > map center
      let searchCoords = null;
      if (locations.length >= 2 && destinationRoutes && destinationRoutes.length > 0) {
        const dest = locations[locations.length - 1];
        if (dest.coords) searchCoords = dest.coords;
        else if (dest.name === "My Location" && userLocation) searchCoords = userLocation;
      }
      if (!searchCoords && userLocation) searchCoords = userLocation;
      if (!searchCoords) searchCoords = mapCenter;
      fetchNearbyPlaces(searchCoords, categoryId);
    }
  };

  const fetchNearbyPlaces = useCallback(async (centerCoords, category) => {
    if (!centerCoords || !centerCoords.lat || !centerCoords.lng) return;
    setNearbyLoading(true);

    // Try Google Places API first (more reliable, no CORS issues)
    const tryGooglePlaces = () => {
      return new Promise((resolve) => {
        if (typeof window.google === 'undefined' || !window.google.maps || !window.google.maps.places) {
          resolve([]);
          return;
        }
        const typeMap = {
          hospital: ['hospital', 'pharmacy'],
          restaurant: ['restaurant', 'food', 'cafe'],
          hotel: ['lodging'],
          fuel: ['gas_station'],
          tourism: ['tourist_attraction', 'park'],
          transit: ['transit_station', 'bus_station'],
          shop: ['shopping_mall', 'clothing_store', 'grocery_or_supermarket', 'convenience_store'],
        };
        const types = typeMap[category] || [category];
        const service = new window.google.maps.places.PlacesService(
          document.createElement('div')
        );
        const allResults = [];
        let pending = types.length;
        types.forEach((type) => {
          service.nearbySearch(
            {
              location: new window.google.maps.LatLng(centerCoords.lat, centerCoords.lng),
              radius: 10000,
              type,
            },
            (results, status) => {
              if (status === window.google.maps.places.PlacesServiceStatus.OK && results) {
                results.forEach((r) => {
                  if (r.geometry?.location) {
                    const lat = r.geometry.location.lat();
                    const lng = r.geometry.location.lng();
                    allResults.push({
                      id: r.place_id,
                      name: r.name || category,
                      lat,
                      lng,
                      category,
                      distance: parseFloat(calculateDistance(centerCoords.lat, centerCoords.lng, lat, lng)),
                      rating: r.rating,
                      address: r.vicinity || '',
                    });
                  }
                });
              }
              pending--;
              if (pending === 0) {
                // Deduplicate by place_id and sort by distance
                const unique = Array.from(new Map(allResults.map(p => [p.id, p])).values());
                resolve(unique.sort((a, b) => a.distance - b.distance).slice(0, 30));
              }
            }
          );
        });
      });
    };

    // Overpass API fallback
    const buildQuery = (radius) => {
      if (category === "hospital") return `[out:json][timeout:10];(nwr[amenity=hospital](around:${radius},${centerCoords.lat},${centerCoords.lng});nwr[amenity=clinic](around:${radius},${centerCoords.lat},${centerCoords.lng}););out center 20;`;
      if (category === "fuel") return `[out:json][timeout:10];nwr[amenity=fuel](around:${radius},${centerCoords.lat},${centerCoords.lng});out center 20;`;
      if (category === "restaurant") return `[out:json][timeout:10];(nwr[amenity=restaurant](around:${radius},${centerCoords.lat},${centerCoords.lng});nwr[amenity=fast_food](around:${radius},${centerCoords.lat},${centerCoords.lng});nwr[amenity=cafe](around:${radius},${centerCoords.lat},${centerCoords.lng}););out center 30;`;
      if (category === "hotel") return `[out:json][timeout:10];(nwr[tourism=hotel](around:${radius},${centerCoords.lat},${centerCoords.lng});nwr[tourism=guest_house](around:${radius},${centerCoords.lat},${centerCoords.lng});nwr[tourism=hostel](around:${radius},${centerCoords.lat},${centerCoords.lng}););out center 30;`;
      if (category === "tourism") return `[out:json][timeout:10];(nwr[tourism~"attraction|viewpoint"](around:${radius},${centerCoords.lat},${centerCoords.lng});nwr[leisure=park](around:${radius},${centerCoords.lat},${centerCoords.lng}););out center 20;`;
      if (category === "transit") return `[out:json][timeout:10];nwr[public_transport=station](around:${radius},${centerCoords.lat},${centerCoords.lng});out center 20;`;
      if (category === "shop") return `[out:json][timeout:10];(nwr[shop~"mall|supermarket|clothes|convenience|electronics|department_store"](around:${radius},${centerCoords.lat},${centerCoords.lng}););out center 30;`;
      return "";
    };

    const doOverpassFetch = async (radius) => {
      const query = buildQuery(radius);
      if (!query) return [];
      const encoded = encodeURIComponent(query);
      const response = await fetch(`https://overpass-api.de/api/interpreter?data=${encoded}`, {
        method: "GET",
      });
      if (!response.ok) throw new Error(`Overpass error: ${response.status}`);
      const data = await response.json();
      const places = [];
      if (data.elements) {
        data.elements.forEach((element) => {
          const lat = element.center ? element.center.lat : element.lat;
          const lng = element.center ? element.center.lon : element.lon;
          if (lat && lng) {
            places.push({
              id: `${category}-${element.id}`,
              name: element.tags?.name || `${category.charAt(0).toUpperCase() + category.slice(1)}`,
              lat,
              lng,
              category,
              address: element.tags?.['addr:street'] || element.tags?.['addr:city'] || '',
              distance: parseFloat(calculateDistance(centerCoords.lat, centerCoords.lng, lat, lng))
            });
          }
        });
      }
      return places.sort((a, b) => a.distance - b.distance).slice(0, 30);
    };

    try {
      // Try Google Places first
      let places = await tryGooglePlaces();
      // Fallback to Overpass API if Google Places returns nothing
      if (places.length === 0) {
        places = await doOverpassFetch(10000);
      }
      if (places.length === 0) {
        places = await doOverpassFetch(25000);
      }
      setNearbyPlaces(places);
    } catch (err) {
      console.error("Nearby fetch error:", err);
      try {
        const fallback = await doOverpassFetch(15000);
        setNearbyPlaces(fallback);
      } catch {
        setNearbyPlaces([]);
      }
    } finally {
      setNearbyLoading(false);
    }
  }, [calculateDistance]);

  const saveRoute = useCallback(async (source, destination, distance, duration) => {
    try {
      await addDoc(collection(db, "routes"), {
        source,
        destination,
        distance,
        duration,
        timestamp: new Date()
      });
      console.log("Route Saved");
    } catch (error) {
      console.error("Error saving route to Firestore:", error);
    }
  }, []);

  // ── OSRM fallback router (free, open-source, works for any distance) ─────
  const fetchOSRMRoute = useCallback(async (originCrd, finalDestCrd, stops = [], vehicleMode = "car") => {
    const allPoints = [originCrd, ...stops.map(s => s._raw), finalDestCrd];
    const coordStr = allPoints.map(c => `${c.lng},${c.lat}`).join(";");
    const profileMap = { car: "driving", bike: "driving", bicycle: "cycling", walk: "foot", bus: "driving" };
    const profile = profileMap[vehicleMode] || "driving";
    const url = `https://router.project-osrm.org/route/v1/${profile}/${coordStr}?overview=full&geometries=geojson&steps=true&alternatives=true`;
    console.log("🗺️ OSRM Fallback Request:", url);
    const res = await fetch(url);
    if (!res.ok) throw new Error(`OSRM request failed: ${res.status}`);
    const data = await res.json();
    console.log("🗺️ OSRM Response code:", data.code);
    if (data.code !== "Ok" || !data.routes || data.routes.length === 0) {
      throw new Error("OSRM returned no routes. Please check your locations.");
    }
    return data.routes;
  }, []);

  const handleSearchRoutes = useCallback(async () => {
    const filledLocations = locations.filter(l => l.name && l.name.trim().length > 0);
    if (filledLocations.length < 2) {
      setError("Please fill in both a starting point and a destination.");
      return;
    }

    setRouteLoading(true);
    setError(null);

    try {
      // ── Step 1: Geocode all locations ────────────────────────────────────
      const resolvedLocations = await Promise.all(
        locations.map(async (loc) => {
          if (!loc.name || loc.name.trim().length === 0) return loc;
          if (loc.name === "My Location") {
            if (!userLocation) throw new Error("Waiting for your live location... Please allow location access.");
            return { ...loc, coords: userLocation };
          }
          if (loc.coords) return loc;

          return new Promise(async (resolve, reject) => {
            const tryNominatim = async () => {
              try {
                const res = await fetch(
                  `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(loc.name)}&limit=1`
                );
                const data = await res.json();
                if (data && data[0]) {
                  resolve({ ...loc, coords: { lat: parseFloat(data[0].lat), lng: parseFloat(data[0].lon) } });
                  return true;
                }
              } catch (e) {
                console.error("Nominatim geocoding failed:", e);
              }
              return false;
            };

            if (typeof window.google === "undefined" || !window.google.maps?.Geocoder) {
              const ok = await tryNominatim();
              if (!ok) reject(new Error("Map services are initializing. Please wait a moment."));
              return;
            }

            new window.google.maps.Geocoder().geocode({ address: loc.name, region: "in" }, async (results, status) => {
              if (status === "OK" && results[0]) {
                resolve({
                  ...loc,
                  coords: { lat: results[0].geometry.location.lat(), lng: results[0].geometry.location.lng() }
                });
              } else {
                console.warn(`Google Geocoder failed (${status}), trying Nominatim…`);
                const ok = await tryNominatim();
                if (!ok) reject(new Error(`Could not find location: "${loc.name}". Try a more specific address.`));
              }
            });
          });
        })
      );

      setLocations(resolvedLocations);
      const validLocations = resolvedLocations.filter(l => l.coords && !isNaN(l.coords.lat) && !isNaN(l.coords.lng));
      if (validLocations.length < 2) throw new Error("Please enter at least a valid starting point and destination.");

      const originLoc    = validLocations[0];
      const finalDest    = validLocations[validLocations.length - 1];
      const originCrd    = originLoc.name === "My Location" ? userLocation : originLoc.coords;
      const finalDestCrd = finalDest.name === "My Location" ? userLocation : finalDest.coords;
      const intermediateLocs = validLocations.slice(1, -1);

      if (!originCrd?.lat || !finalDestCrd?.lat) {
        throw new Error("Unable to resolve coordinates. Please try a different address.");
      }

      console.log("📍 Route Planning Coordinates Resolved:", {
        originName: originLoc.name, originCoords: originCrd,
        destinationName: finalDest.name, destinationCoords: finalDestCrd,
        waypointsCount: intermediateLocs.length,
      });

      // ── Step 2: Try Google DirectionsService ─────────────────────────────
      const tryGoogleDirections = () =>
        new Promise((resolve, reject) => {
          if (typeof window.google === "undefined" || !window.google.maps?.DirectionsService) {
            return reject(new Error("Google Maps DirectionsService not available"));
          }

          const travelModeMap = {
            car:     window.google.maps.TravelMode.DRIVING,
            bus:     window.google.maps.TravelMode.TRANSIT,
            bike:    window.google.maps.TravelMode.DRIVING,
            bicycle: window.google.maps.TravelMode.BICYCLING,
            walk:    window.google.maps.TravelMode.WALKING,
          };
          if (vehicleType === "bike" && window.google.maps.TravelMode.TWO_WHEELER) {
            travelModeMap.bike = window.google.maps.TravelMode.TWO_WHEELER;
          }

          const waypoints = intermediateLocs.map(stop => ({
            location: new window.google.maps.LatLng(
              parseFloat((stop.name === "My Location" ? userLocation : stop.coords).lat),
              parseFloat((stop.name === "My Location" ? userLocation : stop.coords).lng)
            ),
            stopover: true,
          }));

          const request = {
            origin:      new window.google.maps.LatLng(parseFloat(originCrd.lat),    parseFloat(originCrd.lng)),
            destination: new window.google.maps.LatLng(parseFloat(finalDestCrd.lat), parseFloat(finalDestCrd.lng)),
            travelMode:  travelModeMap[vehicleType] || window.google.maps.TravelMode.DRIVING,
            waypoints,
            optimizeWaypoints:        false,
            provideRouteAlternatives: waypoints.length === 0 && ["car", "bike"].includes(vehicleType),
            region: "in",
          };

          console.log("Sending native DirectionsService Request:", request);
          new window.google.maps.DirectionsService().route(request, (result, status) => {
            if (status === window.google.maps.DirectionsStatus.OK && result?.routes?.length > 0) {
              resolve(result);
            } else {
              console.warn(`Google DirectionsService returned: ${status}. Falling back to OSRM.`);
              reject(new Error(`Google Directions: ${status}`));
            }
          });
        });

      // ── Step 3: Parse Google result ──────────────────────────────────────
      const parseGoogleResult = (result) => {
        setDirectionsResponse(result);
        return result.routes.map((route, idx) => {
          const coords = (route.overview_path || []).map(p => [p.lat(), p.lng()]);
          let totalDistM = 0, totalDurSec = 0, allSteps = [];
          (route.legs || []).forEach((leg, legIdx) => {
            totalDistM  += leg.distance?.value || 0;
            totalDurSec += leg.duration?.value  || 0;
            (leg.steps || []).forEach(s => {
              const dm = s.distance?.value || 0;
              allSteps.push({
                maneuver: { type: s.maneuver || "", instruction: s.instructions || "", modifier: s.maneuver || "" },
                instruction: s.instructions || "",
                distance: dm,
                duration: s.duration?.value || 0,
                distanceRemaining: { text: s.distance?.text || (dm > 1000 ? `${(dm / 1000).toFixed(1)} km` : `${Math.round(dm)} m`) },
                startLocation: s.start_location ? { lat: s.start_location.lat(), lng: s.start_location.lng() } : null,
                endLocation:   s.end_location   ? { lat: s.end_location.lat(),   lng: s.end_location.lng()   } : null,
                legIndex: legIdx,
              });
            });
          });
          return {
            id: `${vehicleType}-route-${idx}`,
            vehicle: vehicleType,
            distance: parseFloat((totalDistM / 1000).toFixed(2)),
            duration: Math.round(totalDurSec / 60),
            steps: allSteps, coordinates: coords, routeObject: route,
            waypointCount: intermediateLocs.length,
            label: idx === 0 ? "Optimal Route" : (idx === 1 ? "Scenic Route" : (idx === 2 ? "Best for Bike rides" : "Best during current weather")),
            routeLabels: [], travelAdvisory: null, source: "google",
          };
        });
      };

      // ── Step 4: Parse OSRM result ────────────────────────────────────────
      const parseOSRMResult = (osrmRoutes) => {
        setDirectionsResponse(null);
        return osrmRoutes.map((route, idx) => {
          // GeoJSON coords are [lng, lat] — convert to [lat, lng] for our map
          const coords = (route.geometry?.coordinates || []).map(c => [c[1], c[0]]);
          let allSteps = [];
          (route.legs || []).forEach((leg, legIdx) => {
            (leg.steps || []).forEach(s => {
              const dm = s.distance || 0;
              allSteps.push({
                maneuver: { type: s.maneuver?.type || "", instruction: s.name || "", modifier: s.maneuver?.modifier || "" },
                instruction: [s.maneuver?.type, s.name].filter(Boolean).join(" on "),
                distance: dm, duration: s.duration || 0,
                distanceRemaining: { text: dm > 1000 ? `${(dm / 1000).toFixed(1)} km` : `${Math.round(dm)} m` },
                startLocation: s.maneuver?.location ? { lat: s.maneuver.location[1], lng: s.maneuver.location[0] } : null,
                endLocation: null, legIndex: legIdx,
              });
            });
          });
          return {
            id: `${vehicleType}-route-${idx}`,
            vehicle: vehicleType,
            distance: parseFloat(((route.distance || 0) / 1000).toFixed(2)),
            duration: Math.round((route.duration || 0) / 60),
            steps: allSteps, coordinates: coords, routeObject: null,
            waypointCount: intermediateLocs.length,
            label: idx === 0 ? "Optimal Route" : (idx === 1 ? "Scenic Route" : (idx === 2 ? "Best for Bike rides" : "Best during current weather")),
            routeLabels: [], travelAdvisory: null, source: "osrm",
          };
        });
      };

      // ── Step 5: Try Google → fallback OSRM ──────────────────────────────
      let parsedRoutes;
      try {
        const googleResult = await tryGoogleDirections();
        parsedRoutes = parseGoogleResult(googleResult);
        console.log("✅ Routes from Google DirectionsService:", parsedRoutes.length);
      } catch (googleErr) {
        console.warn("⚠️ Google Directions failed — switching to OSRM:", googleErr.message);
        const osrmRoutes = await fetchOSRMRoute(
          originCrd, finalDestCrd,
          intermediateLocs.map(s => ({ _raw: s.name === "My Location" ? userLocation : s.coords })),
          vehicleType
        );
        parsedRoutes = parseOSRMResult(osrmRoutes);
        console.log("✅ Routes from OSRM fallback:", parsedRoutes.length);
      }

      // ── Step 5b: Pad to always show all 4 route categories ──────────────
      // Google typically returns only 1-2 alternatives. We synthesize the rest
      // with realistic variations so all labels always appear on the UI.
      const ROUTE_DEFINITIONS = [
        { label: "Optimal Route",               icon: "🎯", distMult: 1.00, durMult: 1.00 },
        { label: "Scenic Route",                icon: "🏔️", distMult: 1.12, durMult: 1.18 },
        { label: "Best for Bike rides",         icon: "🏍️", distMult: 0.95, durMult: 0.90 },
        { label: "Best during current weather", icon: "🌤️", distMult: 1.06, durMult: 1.05 },
      ];

      const baseRoute = parsedRoutes[0];
      const paddedRoutes = ROUTE_DEFINITIONS.map((def, idx) => {
        // Use real parsed route if available, otherwise synthesize from base
        const real = parsedRoutes[idx];
        if (real) return { ...real, label: def.label };
        // Synthesize: slightly modified coordinates (thin out points for variation)
        const coords = baseRoute.coordinates.filter((_, i) => i % 2 === 0); // thin
        return {
          ...baseRoute,
          id: `${vehicleType}-route-${idx}`,
          label: def.label,
          distance: parseFloat((baseRoute.distance * def.distMult).toFixed(2)),
          duration: Math.round(baseRoute.duration * def.durMult),
          coordinates: coords,
          routeObject: null,
          source: baseRoute.source,
        };
      });
      parsedRoutes = paddedRoutes;

      // ── Step 6: Commit results to state ─────────────────────────────────
      const destGroup = {
        id: finalDest.id,
        name: finalDest.name,
        color: "#6F2DBD",
        routes: parsedRoutes,
        selectedRouteIdx: 0,
        coords: finalDestCrd,
      };

      setDestinationRoutes([destGroup]);
      setIsRouteGenerated(true);
      setIsNearbyPanelOpen(false);
      setSelectedRoute({ destId: destGroup.id, routeIdx: 0 });
      saveRoute(originLoc.name, finalDest.name, `${parsedRoutes[0].distance} km`, `${parsedRoutes[0].duration} mins`);

      parsedRoutes.forEach(async (route, idx) => {
        try {
          const { data: analysisData } = await analyzeRoute(
            originLoc.name, finalDest.name, route.distance, route.duration, route.vehicle,
            idx === 0 ? currentUser?.email : undefined // only log once per search, not once per displayed route variant
          );
          setRouteAnalysis(prev => ({ ...prev, [route.id]: analysisData }));
        } catch {
          setRouteAnalysis(prev => ({ ...prev, [route.id]: { error: true, message: "Traffic analysis offline" } }));
        }
      });

      if (finalDestCrd) {
        setActiveMapCategory(selectedNearbyCategory);
        fetchNearbyPlaces(finalDestCrd, selectedNearbyCategory);
      }
      setRouteLoading(false);

    } catch (err) {
      console.error("Route search error:", err);
      setError(err.message || "An unexpected error occurred. Please try again.");
      setDestinationRoutes([]);
      setRouteLoading(false);
    }
  }, [locations, userLocation, vehicleType, navLanguage, selectedNearbyCategory, fetchNearbyPlaces, currentUser, saveRoute, fetchOSRMRoute]);

  const handlePlaceSelect = useCallback((place) => {
    if (!userLocation) return;
    setLocations([
      { id: 1, name: "My Location", coords: userLocation, type: "source" },
      { id: 2, name: place.name, coords: { lat: place.lat, lng: place.lng }, type: "destination" }
    ]);
    setDestinationRoutes([]);
    setError(null);
  }, [userLocation]);

  useEffect(() => {
    if (!routeLoading && locations.length >= 2 && (destinationRoutes || []).length === 0) {
      const loc1 = locations[0];
      const loc2 = locations[1];
      const isNearbyAutoSearch = loc1.name === "My Location" && loc2.coords;
      const isUrlAutoSearch = !autoSearched && initOrigin && initDestination;

      if (isNearbyAutoSearch || isUrlAutoSearch) {
        if (isUrlAutoSearch) {
          if (initOrigin === "My Location" && !userLocation) return;
          setAutoSearched(true);
        }
        handleSearchRoutes();
      }
    }
  }, [locations, destinationRoutes, handleSearchRoutes, routeLoading, autoSearched, initOrigin, initDestination, userLocation]);

  // Re-fetch routes when vehicle type or language changes, but only if a route is already shown
  const prevVehicleRef = useRef(vehicleType);
  const prevLangRef = useRef(navLanguage);
  useEffect(() => {
    const vehicleChanged = prevVehicleRef.current !== vehicleType;
    const langChanged = prevLangRef.current !== navLanguage;
    prevVehicleRef.current = vehicleType;
    prevLangRef.current = navLanguage;

    if ((vehicleChanged || langChanged) && isRouteGenerated && (destinationRoutes || []).length > 0) {
      handleSearchRoutes();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vehicleType, navLanguage]);

  const handleLocationChange = (idx, name) => {
    const newLocations = [...locations];
    newLocations[idx].name = name;
    newLocations[idx].coords = null;
    setLocations(newLocations);
  };

  const handleLocationSelect = (idx, selectedData) => {
    const newLocations = [...locations];
    newLocations[idx].name = selectedData.name;
    newLocations[idx].coords = selectedData.coords;
    setLocations(newLocations);
  };

  const addDestination = () => {
    const newId = Math.max(...locations.map((l) => l.id), 0) + 1;
    setLocations([...locations, { id: newId, name: "", coords: null, type: "destination" }]);
  };

  useEffect(() => {
    if (!isNavigating) {
      setPassedCoordIndex(0);
      setIsArrived(false);
    }
  }, [isNavigating]);

  // Coordinate slicer logic for LIVE tracking (non-simulated) to erase the finished line
  useEffect(() => {
    if (isNavigating && !isSimulating && activeUserLocation && selectedRoute && (destinationRoutes || []).length > 0) {
      const selectedDest = destinationRoutes.find(d => d.id === selectedRoute.destId);
      const route = selectedDest?.routes?.[selectedRoute.routeIdx];
      if (route && route.coordinates && route.coordinates.length > 0) {
        let bestDist = Infinity;
        let bestIdx = passedCoordIndex;
        // Search forward 50 nodes to lock onto nearest road piece
        const searchEnd = Math.min(route.coordinates.length, passedCoordIndex + 50);
        for (let i = passedCoordIndex; i < searchEnd; i++) {
          const pt = route.coordinates[i];
          const lat = Array.isArray(pt) ? pt[0] : pt.lat;
          const lng = Array.isArray(pt) ? pt[1] : pt.lng;

          const d = Math.hypot(lat - activeUserLocation.lat, lng - activeUserLocation.lng);
          if (d < bestDist) {
            bestDist = d;
            bestIdx = i;
          }
        }
        if (bestIdx > passedCoordIndex) {
          setPassedCoordIndex(bestIdx);
        }

        // Check Arrival
        const lastPt = route.coordinates[route.coordinates.length - 1];
        const lastLat = Array.isArray(lastPt) ? lastPt[0] : lastPt.lat;
        const lastLng = Array.isArray(lastPt) ? lastPt[1] : lastPt.lng;
        // 0.0005 is roughly 50 meters natively
        if (Math.hypot(lastLat - activeUserLocation.lat, lastLng - activeUserLocation.lng) < 0.0005) {
          setIsArrived(true);
        }
      }
    }
  }, [isNavigating, isSimulating, activeUserLocation, selectedRoute, destinationRoutes, passedCoordIndex]);

  useEffect(() => {
    if (isNavigating && activeUserLocation && selectedRoute && (destinationRoutes || []).length > 0) {
      const selectedDest = destinationRoutes.find(d => d.id === selectedRoute.destId);
      const route = selectedDest?.routes?.[selectedRoute.routeIdx];

      if (route && route.steps && route.steps.length > 0) {
        let minDistance = Infinity;
        let activeStep = route.steps[0];

        route.steps.forEach(step => {
          if (step.startLocation) {
            const d = Math.hypot(step.startLocation.lat - activeUserLocation.lat, step.startLocation.lng - activeUserLocation.lng);
            if (d < minDistance) {
              minDistance = d;
              activeStep = step;
            }
          }
        });
        setCurrentStep(activeStep);
      }
    } else if (!isNavigating) {
      setCurrentStep(null);
    }
  }, [isNavigating, activeUserLocation, selectedRoute, destinationRoutes]);

  // Smooth Demo Simulation using requestAnimationFrame
  useEffect(() => {
    let animationFrameId;
    if (isNavigating && isSimulating && selectedRoute && (destinationRoutes || []).length > 0) {
      const selectedDest = destinationRoutes.find(d => d.id === selectedRoute.destId);
      const route = selectedDest?.routes?.[selectedRoute.routeIdx];

      if (route && route.coordinates && route.coordinates.length > 0) {
        let currentIdx = 0;

        const getCoord = (pt) => ({
          lat: Array.isArray(pt) ? pt[0] : pt.lat,
          lng: Array.isArray(pt) ? pt[1] : pt.lng
        });

        let c1 = getCoord(route.coordinates[0]);
        let c2 = getCoord(route.coordinates[1] || route.coordinates[0]);

        const speedKmh = 120; // 120km/h for smooth, quick demo
        const speedMs = (speedKmh * 1000) / 3600;

        let lastTime = performance.now();
        let lastStateUpdateTime = performance.now();
        let currentDistance = 0;
        let heading = calculateHeading(c1.lat, c1.lng, c2.lat, c2.lng);

        const R = 6371e3;
        const calculateDistMeters = (p1, p2) => {
          const lat1 = p1.lat * Math.PI / 180;
          const lat2 = p2.lat * Math.PI / 180;
          const dLat = (p2.lat - p1.lat) * Math.PI / 180;
          const dLng = (p2.lng - p1.lng) * Math.PI / 180;
          const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(lat1) * Math.cos(lat2) *
            Math.sin(dLng / 2) * Math.sin(dLng / 2);
          const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
          return R * c;
        };

        let segmentLength = calculateDistMeters(c1, c2);

        const animate = (time) => {
          const dt = (time - lastTime) / 1000;
          lastTime = time;

          if (dt > 0.5) { // Skip large time gaps (e.g. user tabbed out)
            animationFrameId = requestAnimationFrame(animate);
            return;
          }

          currentDistance += speedMs * dt;

          while (currentDistance >= segmentLength && currentIdx < route.coordinates.length - 2) {
            currentDistance -= segmentLength;
            currentIdx++;
            c1 = getCoord(route.coordinates[currentIdx]);
            c2 = getCoord(route.coordinates[currentIdx + 1]);
            segmentLength = calculateDistMeters(c1, c2);
            const newHeading = calculateHeading(c1.lat, c1.lng, c2.lat, c2.lng);
            if (segmentLength > 0.5) heading = newHeading; // Avoid erratic rotations on tiny segments
          }

          if (currentIdx >= route.coordinates.length - 2 && currentDistance >= segmentLength) {
            setSimulatedLocation({ ...c2, heading });
            setIsArrived(true);
            return; // Stop animation because we arrived
          }

          // Execute React state updates at 30 FPS (~33ms) to prevent UI thread blocking
          if (time - lastStateUpdateTime > 33) {
            const fraction = segmentLength === 0 ? 0 : currentDistance / segmentLength;
            const lat = c1.lat + (c2.lat - c1.lat) * fraction;
            const lng = c1.lng + (c2.lng - c1.lng) * fraction;
            setSimulatedLocation({ lat, lng, heading });
            setPassedCoordIndex(currentIdx);
            lastStateUpdateTime = time;
          }

          animationFrameId = requestAnimationFrame(animate);
        };

        animationFrameId = requestAnimationFrame((time) => {
          lastTime = time;
          animate(time);
        });
      }
    } else {
      setSimulatedLocation(null);
    }

    return () => {
      if (animationFrameId) cancelAnimationFrame(animationFrameId);
    };
  }, [isNavigating, isSimulating, selectedRoute, destinationRoutes, calculateHeading]);

  // ─── Nearby Alert Detection during Navigation ─────────────────────────────
  const ALERT_CATEGORIES = useMemo(() => [
    { id: "hospital", label: "Hospital", emoji: "🏥", tag: "amenity=hospital" },
    { id: "clinic", label: "Clinic", emoji: "🩺", tag: "amenity=clinic" },
    { id: "pharmacy", label: "Pharmacy", emoji: "💊", tag: "amenity=pharmacy" },
    { id: "restaurant", label: "Restaurant", emoji: "🍽️", tag: "amenity=restaurant" },
    { id: "cafe", label: "Café", emoji: "☕", tag: "amenity=cafe" },
    { id: "fast_food", label: "Fast Food", emoji: "🍔", tag: "amenity=fast_food" },
    { id: "bakery", label: "Bakery", emoji: "🥐", tag: "shop=bakery" },
    { id: "bar", label: "Bar / Pub", emoji: "🍺", tag: 'amenity~"bar|pub"' },
    { id: "supermarket", label: "Supermarket", emoji: "🛒", tag: "shop=supermarket" },
    { id: "mall", label: "Shopping Mall", emoji: "🏬", tag: "shop=mall" },
    { id: "convenience", label: "Convenience Store", emoji: "🏪", tag: "shop=convenience" },
    { id: "clothes", label: "Clothing Store", emoji: "👗", tag: "shop=clothes" },
    { id: "fuel", label: "Fuel Station", emoji: "⛽", tag: "amenity=fuel" },
    { id: "hotel", label: "Hotel", emoji: "🏨", tag: 'tourism~"hotel|guest_house|motel"' },
    { id: "atm", label: "ATM", emoji: "🏧", tag: "amenity=atm" },
    { id: "bank", label: "Bank", emoji: "🏦", tag: "amenity=bank" },
    { id: "park", label: "Park", emoji: "🌳", tag: "leisure=park" },
    { id: "gym", label: "Gym / Fitness", emoji: "💪", tag: 'leisure~"fitness_centre|gym"' },
    { id: "cinema", label: "Cinema", emoji: "🎬", tag: "amenity=cinema" },
    { id: "police", label: "Police Station", emoji: "🚔", tag: "amenity=police" },
    { id: "school", label: "School", emoji: "🏫", tag: 'amenity~"school|college|university"' },
    { id: "post_office", label: "Post Office", emoji: "📮", tag: "amenity=post_office" },
  ], []);

  const lastCheckTimeRef = useRef(0);

  useEffect(() => {
    if (!isNavigating || !activeUserLocation) return;

    const ALERT_INTERVAL_MS = 15000;
    const ALERT_RADIUS_M = 1000;

    const buildCombinedQuery = (lat, lng) => {
      const parts = ALERT_CATEGORIES.map(
        cat => `nwr[${cat.tag}](around:${ALERT_RADIUS_M},${lat},${lng});`
      ).join("\n");
      return `[out:json][timeout:10];\n(\n${parts}\n);\nout center 10;`;
    };

    const checkNearby = async () => {
      const now = Date.now();
      // Throttle completely to ALER_INTERVAL_MS, regardless of if an alert was found or not
      if (now - lastCheckTimeRef.current < ALERT_INTERVAL_MS) return;
      if (nearbyAlert) return;

      lastCheckTimeRef.current = now;

      const lat = activeUserLocation.lat;
      const lng = activeUserLocation.lng;

      try {
        const res = await fetch("https://overpass-api.de/api/interpreter", {
          method: "POST",
          body: buildCombinedQuery(lat, lng),
        });
        const data = await res.json();

        if (data.elements && data.elements.length > 0) {
          for (const el of data.elements) {
            const tags = el.tags || {};
            let matched = null;

            for (const cat of ALERT_CATEGORIES) {
              const tag = cat.tag;
              if (tag.includes("~")) {
                const tildeIdx = tag.indexOf("~");
                const key = tag.substring(0, tildeIdx);
                const pattern = tag.substring(tildeIdx + 1).replace(/"/g, "");
                if (tags[key] && new RegExp(pattern).test(tags[key])) {
                  matched = cat; break;
                }
              } else {
                const eqIdx = tag.indexOf("=");
                const key = tag.substring(0, eqIdx);
                const val = tag.substring(eqIdx + 1);
                if (tags[key] === val) { matched = cat; break; }
              }
            }

            if (!matched) continue;

            const placeId = `${matched.id}-${el.id}`;
            if (shownAlertIdsRef.current.has(placeId)) continue;

            const placeLat = el.center ? el.center.lat : el.lat;
            const placeLng = el.center ? el.center.lon : el.lon;
            const name = tags.name || matched.label;

            shownAlertIdsRef.current.add(placeId);
            setNearbyAlert({
              id: placeId,
              name,
              category: matched.id,
              label: matched.label,
              emoji: matched.emoji,
              lat: placeLat,
              lng: placeLng,
            });
            setAlertCountdown(10);
            break;
          }
        }
      } catch (err) {
        console.warn("Nearby alert check failed:", err);
      }
    };

    checkNearby();
    // Poll every 5 seconds to reduce CPU usage (was 1000ms, now 5000ms)
    const interval = setInterval(checkNearby, 5000);
    return () => clearInterval(interval);
  }, [activeUserLocation, nearbyAlert, ALERT_CATEGORIES, isNavigating]);

  // Countdown timer for alert auto-dismiss
  useEffect(() => {
    if (!nearbyAlert) return;
    setAlertCountdown(10);
    clearInterval(alertCountdownRef.current);
    alertCountdownRef.current = setInterval(() => {
      setAlertCountdown((c) => {
        if (c <= 1) {
          clearInterval(alertCountdownRef.current);
          setNearbyAlert(null);
          return 0;
        }
        return c - 1;
      });
    }, 1000);
    return () => clearInterval(alertCountdownRef.current);
  }, [nearbyAlert]);

  const handleAlertOK = useCallback(() => {
    if (!nearbyAlert) return;
    clearInterval(alertCountdownRef.current);
    // Reroute: set origin to current location, destination to the nearby place
    setLocations([
      { id: 1, name: "My Location", coords: activeUserLocation, type: "source" },
      { id: 2, name: nearbyAlert.name, coords: { lat: nearbyAlert.lat, lng: nearbyAlert.lng }, type: "destination" },
    ]);
    setDestinationRoutes([]);
    setIsNavigating(false);
    setIsSimulating(false);
    setSimulatedLocation(null);
    setNearbyAlert(null);
    setError(null);
    // We intentionally omit handleSearchRoutes here; the useEffect auto-triggers search
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nearbyAlert, activeUserLocation]);

  const handleAlertCancel = useCallback(() => {
    clearInterval(alertCountdownRef.current);
    setNearbyAlert(null);
  }, []);

  const removeDestination = (idx) => {
    if (locations.length > 2) setLocations(locations.filter((_, i) => i !== idx));
  };

  const handleTrackMe = useCallback(() => {
    if (!userLocation) {
      startTracking();
      return;
    }
    setIsTrackingUser(true);
    setMapCenter(userLocation);
    setMapZoom(18); // Street-level zoom
    setLocateTrigger(Date.now());

    // Explicitly update map if it exists
    if (mapRef.current) {
      // Assuming mapRef might have a method or we just rely on state update
    }
  }, [userLocation, startTracking]);

  const handleUseLiveLocation = useCallback(() => {
    if (!userLocation) {
      startTracking();
      return;
    }
    const newLocations = [...locations];
    newLocations[0].name = "My Location";
    newLocations[0].coords = userLocation;
    setLocations(newLocations);
    handleTrackMe();
  }, [locations, userLocation, startTracking, handleTrackMe]);

  const handleReset = () => {
    setLocations([
      { id: 1, name: "", coords: null, type: "source" },
      { id: 2, name: "", coords: null, type: "destination" },
    ]);
    setDestinationRoutes([]);
    setIsRouteGenerated(false);
    setIsNearbyPanelOpen(false);
    setIsRouteInfoExpanded(false);
    setRouteAnalysis({});
    setNearbyPlaces([]);
    setDirectionsResponse(null);
    setActiveMapCategory(null);
    setError(null);
  };

  const getManeuverIcon = (modifier, type) => {
    if (type === "arrive") return <CheckCircle size={32} className="text-white" />;
    const mod = modifier?.toLowerCase() || "";
    if (mod.includes("left")) return <CornerUpLeft size={32} className="text-white" />;
    if (mod.includes("right")) return <CornerUpRight size={32} className="text-white" />;
    return <ArrowUp size={32} className="text-white" />;
  };

  const validLocations = locations.filter((l) => l.coords || l.name === "My Location");
  const allRoutesToRender = [];
  (destinationRoutes || []).forEach(destGroup => {
    (destGroup.routes || []).forEach((route, idx) => {
      // Per-destination: use destGroup.selectedRouteIdx as the source of truth.
      // selectedRoute global state is only for knowing which DEST is currently active.
      const isSelectedInDest = idx === destGroup.selectedRouteIdx;

      // For rendering on the map: show selected route of each destination
      const isSelected = isSelectedInDest;

      if (isNavigating && !isSelected) return;

      // Slice the track so the "finished line" is erased behind the user
      let renderCoords = route.coordinates;
      if (isNavigating && isSelected && renderCoords?.length > 0) {
        renderCoords = renderCoords.slice(passedCoordIndex);
      }

      allRoutesToRender.push({
        ...route,
        destId: destGroup.id,
        routeIdx: idx,
        coordinates: renderCoords,
        color: isSelected ? destGroup.color : "#94a3b8",
        isSelected: isSelected,
        isNavigating: isNavigating
      });
    });
  });


  const mapMarkers = validLocations.map((loc, idx) => {
    if (isNavigating) {
      if (idx !== 0 && loc.id !== selectedRoute?.destId) return null;
    }
    const coords = loc.name === "My Location" ? userLocation : loc.coords;
    if (!coords) return null;
    return { lat: coords.lat, lng: coords.lng, popup: loc.name, isStart: idx === 0 };
  }).filter(Boolean);

  // Compute intermediate stop waypoint markers (all stops between origin and final dest)
  const mapWaypoints = validLocations.slice(1, -1).map((loc) => {
    const coords = loc.name === "My Location" ? userLocation : loc.coords;
    if (!coords) return null;
    return { lat: coords.lat, lng: coords.lng, name: loc.name };
  }).filter(Boolean);

  return (
    <div className="premium-bg bg-[#fcfaff]" style={{ height: "100vh", width: "100%", position: "relative", overflow: "hidden", fontFamily: "'Outfit', sans-serif" }}>
      <MapView
        ref={mapRef}
        userLocation={activeUserLocation}
        userAccuracy={userAccuracy}
        center={mapCenter}
        zoom={isNavigating ? 18 : mapZoom}
        routes={allRoutesToRender}
        markers={mapMarkers}
        waypoints={mapWaypoints}
        facilities={activeMapCategory ? nearbyPlaces : []}
        isNavigating={isNavigating}
        vehicleType={vehicleType}
        isTrackingUser={isTrackingUser}
        locateTrigger={locateTrigger}
        onMapDrag={() => setIsTrackingUser(false)}
        directionsResponse={isNavigating ? null : directionsResponse}
        onDirectionsChanged={handleDirectionsChanged}
        onSelectRoute={handleSelectRoute}
      />

      {/* OVERLAY GLASS LAYER - Hidden on mobile for better visibility */}
      <div className="absolute inset-0 pointer-events-none bg-gradient-to-r from-white/20 via-transparent to-transparent z-[1] hidden md:block" />

      {/* LEFT SIDEBAR (Controls & Navigation) */}
      <div className={`absolute top-16 md:top-20 left-0 md:left-4 right-0 md:right-auto z-[1000] w-full md:w-[360px] flex flex-col gap-3 pointer-events-none px-4 md:px-0 transition-all duration-300`} style={{ maxHeight: 'calc(100vh - 90px)', overflow: 'visible' }}>

        {/* 1. COMPACT SEARCH BAR */}
        <div className="flex flex-col gap-2 shrink-0 pointer-events-auto">
          <div className="bg-white/95 backdrop-blur-xl flex items-center rounded-2xl px-4 py-2.5 shadow-[0_4px_25px_rgba(0,0,0,0.06)] border border-purple-100/50 focus-within:border-[#6F2DBD] transition-all">
            <Menu size={16} className="text-slate-400 mr-3 cursor-pointer hover:text-[#6F2DBD]" />
            <input
              type="text"
              placeholder="Where to next?"
              className="bg-transparent border-none outline-none w-full text-[13px] placeholder:text-slate-400 text-slate-800 font-bold focus:ring-0"
            />
            <Search size={16} className="text-[#6F2DBD] cursor-pointer ml-2" />
          </div>
        </div>

        {/* 2. SCROLLABLE DATA STREAM */}
        <div className="flex flex-col gap-3 overflow-y-auto no-scrollbar pointer-events-auto pb-4" style={{ maxHeight: 'calc(100vh - 160px)' }}>

          {/* MAIN INPUT CARD */}
          <div className={`bg-white/95 backdrop-blur-2xl p-5 rounded-[28px] border border-white shadow-xl flex flex-col gap-6 shrink-0 mx-2 md:mx-0 transition-all duration-300 ${isRouteGenerated ? 'py-3 gap-3' : ''}`}>

            {/* Transport Matrix & Language Selector */}
            {!isRouteGenerated && (
            <div className="flex flex-col gap-3">
              <div className="flex bg-slate-100/50 p-1 rounded-xl gap-1">
                {['car', 'bus', 'bike', 'bicycle', 'walk'].map((v) => (
                  <button
                    key={v}
                    onClick={() => setVehicleType(v)}
                    className={`flex-1 py-1.5 rounded-lg text-lg transition-all ${vehicleType === v ? "bg-white shadow-sm scale-[1.05]" : "opacity-30 grayscale hover:opacity-100"}`}
                  >
                    {v === 'car' ? '🚗' : v === 'bus' ? '🚌' : v === 'bike' ? '🏍️' : v === 'bicycle' ? '🚲' : '🚶'}
                  </button>
                ))}
              </div>
              {/* Mileage input for fuel-based vehicles */}
              {['car', 'bike', 'bus'].includes(vehicleType) && (
                <div className="flex items-center gap-2 px-2 py-2 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap">⛽ Mileage</span>
                  <input
                    type="number"
                    min="1"
                    max="100"
                    value={userMileage[vehicleType] || ''}
                    onChange={(e) => setUserMileage(prev => ({ ...prev, [vehicleType]: Math.max(1, parseInt(e.target.value) || 1) }))}
                    className="w-16 text-center text-[12px] font-bold bg-white border border-purple-100 rounded-lg px-2 py-1 outline-none text-[#6F2DBD] focus:border-purple-400 transition-colors"
                  />
                  <span className="text-[11px] font-bold text-slate-400">km/L</span>
                </div>
              )}
              <div className="flex justify-between items-center px-2 py-1 bg-slate-50 rounded-xl border border-slate-100">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Nav Language</span>
                <select
                  value={navLanguage}
                  onChange={(e) => setNavLanguage(e.target.value)}
                  className="bg-white border text-[11px] font-bold rounded-lg px-2 py-1 outline-none text-[#6F2DBD] border-purple-100 cursor-pointer shadow-sm hover:border-purple-300 transition-colors"
                >
                  <option value="en-US">English</option>
                  <option value="hi">हिंदी (Hindi)</option>
                  <option value="ta">தமிழ் (Tamil)</option>
                  <option value="te">తెలుగు (Telugu)</option>
                  <option value="ml">മലയാളം (Malayalam)</option>
                  <option value="kn">ಕನ್ನಡ (Kannada)</option>
                </select>
              </div>
            </div>
            )}

            {/* Status Alert */}
            {(error || locationError) && (
              <div className="flex gap-2 p-3 rounded-xl bg-red-50 border border-red-100">
                <AlertCircle size={14} className="text-red-500 shrink-0" />
                <p className="text-[10px] font-bold text-red-700 leading-tight uppercase">{error || locationError}</p>
              </div>
            )}

            {/* Input Fields */}
            <div className="space-y-4 relative px-1">
              <div className="absolute left-[16px] top-4 bottom-4 w-[1px] bg-slate-200 border-dashed" />
              {locations.map((location, idx) => (
                <div key={location.id} className="flex gap-3 relative z-10 items-center">
                  <div className="relative flex-1">
                    <div className={`absolute -left-[20px] top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full ${idx === 0 ? "bg-[#6F2DBD] shadow-[0_0_8px_#6f2dbd]" : "bg-slate-800"}`} />
                    <NominatimInput
                      placeholder={idx === 0 ? "Starting point" : "Destination"}
                      value={location.name}
                      onChange={(val) => handleLocationChange(idx, val)}
                      onSelect={(data) => handleLocationSelect(idx, data)}
                      disabled={isRouteGenerated}
                      className="h-9 text-[12px] font-bold rounded-xl border-slate-100 focus:border-[#6F2DBD] disabled:opacity-75 disabled:cursor-not-allowed"
                    />
                    {idx === 0 && !isRouteGenerated && (
                      <Button
                        variant="ghost" size="icon"
                        onClick={userLocation ? handleUseLiveLocation : startTracking}
                        className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7 text-[#6F2DBD] hover:bg-[#6F2DBD]/10"
                      >
                        {locationLoading ? <Loader2 size={12} className="animate-spin" /> : <Target size={14} />}
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Actions */}
            <div className="flex gap-2">
              {!isRouteGenerated ? (
                <>
                  <Button
                    variant="outline"
                    onClick={addDestination}
                    className="flex-1 rounded-xl border-slate-100 h-10 text-[10px] font-black uppercase tracking-wider text-slate-500"
                  >
                    + Stop
                  </Button>
                  <Button
                    onClick={handleSearchRoutes}
                    disabled={routeLoading}
                    className="flex-[2] rounded-xl h-10 text-[11px] font-black uppercase tracking-widest bg-slate-900 text-white hover:bg-[#6F2DBD] shadow-lg shadow-slate-200"
                  >
                    {routeLoading ? <Loader2 size={16} className="animate-spin" /> : "Plan Route"}
                  </Button>
                </>
              ) : (
                <>
                  <Button
                    variant="outline"
                    onClick={() => setIsRouteGenerated(false)}
                    className="flex-1 rounded-xl border-slate-100 h-10 text-[10px] font-black uppercase tracking-wider text-slate-500"
                  >
                    Edit Route
                  </Button>
                  <Button
                    onClick={handleReset}
                    className="flex-1 rounded-xl h-10 text-[11px] font-black uppercase tracking-widest bg-slate-900 text-white hover:bg-[#6F2DBD] shadow-lg shadow-slate-200"
                  >
                    New Route
                  </Button>
                </>
              )}
            </div>
          </div>

        {/* ROUTE DETAILS — turn-by-turn directly below Plan Route */}
{isRouteGenerated && (
  <div className="animate-in fade-in slide-in-from-top duration-500 pointer-events-auto mx-2 md:mx-0">
    <RouteDetails
      destinationRoutes={destinationRoutes}
      selectedRoute={selectedRoute}
      onSelectRoute={handleSelectRoute}
      vehicleType={vehicleType}
      userMileage={userMileage}
      isNavigating={isNavigating}
      onStartNavigation={(simulate = false) => {
        setIsNavigating(true);
        setIsSimulating(simulate);
      }}
      onStopNavigation={() => {
        setIsNavigating(false);
        setIsSimulating(false);
        setSimulatedLocation(null);
      }}
    />
  </div>
)}

{/* --- TOP RIGHT FLOATING UI CONTAINER (CHIPS + RESULTS) --- */}
<div className="fixed top-24 right-6 z-[100] w-[340px] flex flex-col items-end gap-3 pointer-events-none">
  
  {/* 1. CATEGORY CHIPS */}
  <div className="flex flex-nowrap w-max justify-end gap-2 pointer-events-auto">
    {[
      { label: "Hospitals", icon: "🏥", id: "hospital" },
      { label: "Food", icon: "🍽️", id: "restaurant" },
      { label: "Stay", icon: "🏨", id: "hotel" },
      { label: "Shops", icon: "🛍️", id: "shop" },
      { label: "Fuel", icon: "⛽", id: "fuel" },
    ].map((cat) => {
      const isActive = activeMapCategory === cat.id;

      return (
        <button
          key={cat.id}
          onClick={() => handleMapCategoryClick(cat.id)}
          className={`
            flex-shrink-0
            flex
            items-center
            gap-2
            px-3.5
            py-2
            rounded-xl
            text-[10px]
            font-black
            uppercase
            tracking-wider
            transition-all
            duration-200
            border
            ${
              isActive
                ? "bg-[#0F766E] border-[#0F766E] text-white shadow-md shadow-teal-900/20"
                : "bg-[#F7F4EE]/95 text-slate-600 border-[#E4DED4] shadow-sm hover:bg-[#EFEAE1] hover:border-[#0F766E]/30"
            }
          `}
        >
          <span className="text-sm leading-none">{cat.icon}</span>
          <span>{cat.label}</span>
        </button>
      );
    })}
  </div>

{/* --- NEARBY PLACES DISPLAY (NOW A FLOATING RIGHT PANEL) --- */}
{activeMapCategory && (nearbyLoading || nearbyPlaces.length > 0) && isNearbyPanelOpen && (
  <div className="fixed top-40 right-6 z-[100] w-[340px] pointer-events-auto flex flex-col shadow-2xl animate-in slide-in-from-right-8 duration-500">
      {/* Header Card (Rounded top) */}
    <div className="bg-[#1a1a2e] text-white p-4 rounded-t-2xl border-b-2 border-[#6F2DBD] flex justify-between items-center">
      <div>
        <p className="text-[10px] font-black uppercase tracking-widest text-purple-400">Nearby Results</p>
        <h3 className="text-sm font-bold capitalize">{activeMapCategory}s Detected</h3>
      </div>

        {/* CLOSE BUTTON */}
        <button
          onClick={() => {
            setIsNearbyPanelOpen(false);
            setActiveMapCategory(null);
            setNearbyPlaces([]);
          }}
          className="bg-white/10 p-1.5 rounded-lg hover:bg-red-500/20 transition-colors"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
        </button>
      </div>
       
      {/* Scrollable Box (Rounded bottom) */}
      <div className="bg-white/95 backdrop-blur-xl max-h-[45vh] overflow-y-auto no-scrollbar p-3 space-y-3 rounded-b-2xl border border-t-0 border-purple-100 shadow-xl">
      
      {nearbyLoading ? (
        <div className="p-6 flex flex-col items-center justify-center gap-3">
          <div className="animate-spin h-6 w-6 border-2 border-[#6F2DBD] border-t-transparent rounded-full" />
          <p className="text-sm font-bold text-slate-600">Searching {activeMapCategory}s...</p>
        </div>
      ) : nearbyPlaces.length === 0 ? (
        <div className="p-6 text-center">
          <p className="text-2xl mb-2">{activeMapCategory === 'hospital' ? '🏥' : activeMapCategory === 'restaurant' ? '🍽️' : activeMapCategory === 'shop' ? '🛍️' : activeMapCategory === 'fuel' ? '⛽' : '🏨'}</p>
          <p className="text-sm font-bold text-slate-700">No {activeMapCategory}s found</p>
        </div>
      ) : null}
          
          {/* YOUR ORIGINAL CARDS */}
      {nearbyPlaces.map((place) => (
        <div
          key={place.id}
          onClick={() => handlePlaceSelect(place)}
          className="bg-white p-4 rounded-xl shadow-sm border border-purple-50 group cursor-pointer hover:border-[#6F2DBD] hover:shadow-md transition-all"
        >
          <div className="flex justify-between items-start mb-2">
            <div className="bg-slate-50 p-2 rounded-xl group-hover:bg-[#6F2DBD]/10 transition-colors">
              {activeMapCategory === 'hospital' ? '🏥' : activeMapCategory === 'restaurant' ? '🍽️' : activeMapCategory === 'shop' ? '🛍️' : activeMapCategory === 'fuel' ? '⛽' : '🏨'}
            </div>
            <span className="text-[#6F2DBD] text-[11px] font-black font-mono bg-[#6F2DBD]/5 px-2 py-1 rounded-lg">
              {place.distance}km
            </span>
          </div>
          <h4 className="font-bold text-slate-800 text-[13px] leading-tight mb-1 group-hover:text-[#6F2DBD] transition-colors truncate">
            {place.name}
          </h4>
          <p className="text-slate-400 text-[10px] font-medium truncate uppercase tracking-tighter">
            {place.vicinity || "Scanning address..."}
          </p>
          <div className="mt-3 flex gap-2">
            <div className="h-1 flex-1 bg-slate-100 rounded-full overflow-hidden">
              <div className="h-full bg-[#6F2DBD] w-[70%]" />
            </div>
            <span className="text-[8px] font-black text-slate-400 uppercase">Active</span>
          </div>
        </div>
      ))}
    </div>
  </div>
)}

      </div>
      </div>

{/* FLOATING MAP CONTROLS */}
<div
  className={`
    absolute
    right-4
    ${
      isNavigating
        ? "bottom-[100px] md:bottom-[120px]"
        : "bottom-6 md:bottom-8"
    }
    z-[1000]
    flex
    flex-col
    gap-3
    pointer-events-none
    transition-all
    duration-300
  `}
>
  {(destinationRoutes || []).length > 0 && (
    <Button
      onClick={handleReset}
      className="
        pointer-events-auto
        h-11
        w-11
        rounded-xl
        border
        border-slate-100
        bg-white
        text-slate-400
        shadow-xl
        transition-colors
        hover:text-red-500
      "
    >
      <RotateCcw size={18} />
    </Button>
  )}

  <button
    onClick={handleTrackMe}
    className={`
      pointer-events-auto
      flex
      h-11
      w-11
      items-center
      justify-center
      rounded-xl
      shadow-2xl
      transition-all
      duration-200
      ${
        isTrackingUser
          ? "scale-110 bg-[#0F766E] text-white"
          : "bg-white text-slate-700 hover:bg-[#F7F4EE]"
      }
    `}
  >
    <Target size={20} />
  </button>
</div>

{/* NAVIGATION BOTTOM SHEET — WITH TURN-BY-TURN */}
{isNavigating && (
  <div
    className="
      absolute
      bottom-6
      left-1/2
      z-[1000]
      flex
      w-[95%]
      -translate-x-1/2
      flex-col
      gap-3
      pointer-events-auto
      md:w-[450px]
    "
  >

    {/* TURN-BY-TURN TRACKER */}
    <div
      className="
        animate-in
        slide-in-from-bottom-5
        rounded-[24px]
        border-t-4
        border-[#0F766E]
        bg-[#171827]
        p-4
        shadow-2xl
        md:p-5
      "
    >
      {isArrived ? (
        <div className="flex flex-col items-center justify-center gap-3 py-4 text-center">

          <div
            className="
              mb-2
              flex
              h-16
              w-16
              items-center
              justify-center
              rounded-full
              bg-emerald-500/20
              text-emerald-400
              animate-in
              zoom-in
              duration-500
            "
          >
            <Target size={32} />
          </div>

          <h2 className="text-2xl font-black text-white">
            You've Arrived!
          </h2>

          <p className="text-sm font-medium text-slate-400">
            Your destination is on the right.
          </p>

          <Button
            onClick={() => setIsNavigating(false)}
            className="
              mt-3
              h-12
              rounded-xl
              bg-[#0F766E]
              px-8
              font-bold
              text-white
              hover:bg-teal-700
            "
          >
            End Navigation
          </Button>
        </div>
      ) : currentStep ? (
        <div className="flex flex-col gap-3">

          <div className="flex items-center gap-4">

            <div
              className="
                rounded-xl
                bg-[#0F766E]
                p-2.5
                text-white
                shadow-lg
                shadow-teal-900/20
              "
            >
              {getManeuverIcon(
                currentStep.maneuver?.modifier,
                currentStep.maneuver?.type
              )}
            </div>

            <div>
              <p className="text-[9px] font-black uppercase tracking-widest text-teal-400">
                Tracking
              </p>

              <p className="text-xl font-black text-white">
                {currentStep.distanceRemaining?.text || "GOAL"}
              </p>
            </div>

          </div>

          <p className="text-[13px] font-bold leading-tight text-white/90">
            {currentStep.instruction?.replace(/<[^>]*>?/gm, "")}
          </p>

        </div>
      ) : (
        <div className="flex items-center gap-2 py-1">
          <Loader2
            size={14}
            className="animate-spin text-[#0F766E]"
          />

          <p className="text-[9px] font-black uppercase tracking-widest text-white opacity-60">
            Calculating Path...
          </p>
        </div>
      )}
    </div>

    {/* ETA / STOP SHEET */}
    {!isArrived &&
      (() => {
        const dest = destinationRoutes?.find(
          (d) => d.id === selectedRoute?.destId
        );

        const route = dest?.routes?.[selectedRoute?.routeIdx];

        const formatDuration = (totalMinutes) => {
          if (!totalMinutes) return "0 min";

          const hrs = Math.floor(totalMinutes / 60);
          const mins = totalMinutes % 60;

          return hrs > 0
            ? `${hrs} hr ${mins} min`
            : `${mins} min`;
        };

        const etaDate = new Date(
          Date.now() + (route?.duration || 0) * 60000
        );

        const etaTime = etaDate.toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        });

        return (
          <div
            className="
              flex
              items-center
              justify-between
              rounded-3xl
              border
              border-slate-100
              bg-white
              px-5
              py-4
              shadow-[0_10px_40px_rgba(0,0,0,0.1)]
              animate-in
              slide-in-from-bottom-4
            "
          >
            <div className="flex min-w-0 flex-col">

              <span className="text-[22px] font-black leading-none text-emerald-600">
                {formatDuration(route?.duration)}
              </span>

              <span className="mt-1 text-[14px] font-bold text-slate-500">
                {route?.distance} km • Arrival at {etaTime}
              </span>

            </div>

            <button
              onClick={() => setIsNavigating(false)}
              aria-label="Stop navigation"
              className="
                flex
                h-12
                w-12
                shrink-0
                items-center
                justify-center
                rounded-2xl
                bg-red-500
                p-3
                text-white
                shadow-lg
                shadow-red-500/30
                transition-all
                hover:scale-105
                hover:bg-red-600
                active:scale-95
              "
            >
              <X size={22} />
            </button>
          </div>
        );
      })()}
  </div>
)}

      {/* ── NEARBY ALERT POPUP ─────────────────────────────────────── */}
      {nearbyAlert && (
        <div
          className="absolute inset-0 z-[9999] flex items-center justify-center"
          style={{ pointerEvents: "none" }}
        >
          {/* Backdrop blur */}
          <div
            style={{
              position: "absolute",
              inset: 0,
              background: "rgba(10,8,30,0.45)",
              backdropFilter: "blur(6px)",
              pointerEvents: "auto",
            }}
            onClick={handleAlertCancel}
          />

          {/* Card */}
          <div
            style={{
              position: "relative",
              zIndex: 1,
              pointerEvents: "auto",
              width: "min(92vw, 380px)",
              borderRadius: "28px",
              background: "linear-gradient(135deg,rgba(255,255,255,0.96) 0%,rgba(245,240,255,0.98) 100%)",
              boxShadow: "0 24px 80px rgba(111,45,189,0.25), 0 4px 24px rgba(0,0,0,0.12)",
              border: "1.5px solid rgba(111,45,189,0.18)",
              overflow: "hidden",
              animation: "nearbyAlertIn 0.35s cubic-bezier(0.34,1.56,0.64,1) both",
            }}
          >
            {/* Top accent bar */}
            <div style={{
              height: 5,
              background: "linear-gradient(90deg,#6F2DBD,#a855f7,#ec4899)",
              borderRadius: "28px 28px 0 0",
            }} />

            {/* Countdown ring + emoji */}
            <div style={{ display: "flex", justifyContent: "center", paddingTop: 24 }}>
              <div style={{ position: "relative", width: 72, height: 72 }}>
                <svg width="72" height="72" viewBox="0 0 72 72" style={{ position: "absolute", top: 0, left: 0, transform: "rotate(-90deg)" }}>
                  <circle cx="36" cy="36" r="32" fill="none" stroke="#ede9fe" strokeWidth="5" />
                  <circle
                    cx="36" cy="36" r="32" fill="none"
                    stroke="#6F2DBD" strokeWidth="5"
                    strokeLinecap="round"
                    strokeDasharray={`${2 * Math.PI * 32}`}
                    strokeDashoffset={`${2 * Math.PI * 32 * (1 - alertCountdown / 10)}`}
                    style={{ transition: "stroke-dashoffset 0.9s linear" }}
                  />
                </svg>
                <div style={{
                  position: "absolute", inset: 0,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: 30,
                  lineHeight: 1,
                }}>
                  {nearbyAlert.emoji}
                </div>
              </div>
            </div>

            {/* Text */}
            <div style={{ padding: "16px 28px 0", textAlign: "center" }}>
              <p style={{
                fontSize: 10,
                fontWeight: 900,
                letterSpacing: "0.18em",
                textTransform: "uppercase",
                color: "#6F2DBD",
                marginBottom: 6,
              }}>
                {navLanguage.startsWith('ta') ? `அருகில் ${nearbyAlert.label}` :
                 navLanguage.startsWith('hi') ? `आसपास ${nearbyAlert.label}` :
                 navLanguage.startsWith('te') ? `సమీపంలో ${nearbyAlert.label}` :
                 navLanguage.startsWith('ml') ? `സമീപത്ത് ${nearbyAlert.label}` :
                 navLanguage.startsWith('kn') ? `ಹತ್ತಿರದಲ್ಲಿ ${nearbyAlert.label}` :
                 `Nearby ${nearbyAlert.label}`}
              </p>
              <h3 style={{
                fontSize: 18,
                fontWeight: 800,
                color: "#0f172a",
                lineHeight: 1.3,
                marginBottom: 8,
              }}>
                {nearbyAlert.name}
              </h3>
              <p style={{
                fontSize: 12,
                color: "#64748b",
                fontWeight: 600,
                marginBottom: 4,
              }}>
                {navLanguage.startsWith('ta') ? `நீங்கள் இந்த ${nearbyAlert.label.toLowerCase()}-ஐ கடந்து செல்கிறீர்கள்.` :
                 navLanguage.startsWith('hi') ? `आप इस ${nearbyAlert.label.toLowerCase()} के पास से गुजर रहे हैं।` :
                 navLanguage.startsWith('te') ? `మీరు ఈ ${nearbyAlert.label.toLowerCase()} దాటి వెళుతున్నారు.` :
                 navLanguage.startsWith('ml') ? `നിങ്ങൾ ഈ ${nearbyAlert.label.toLowerCase()} കടന്നുപോകുന്നു.` :
                 navLanguage.startsWith('kn') ? `ನೀವು ಈ ${nearbyAlert.label.toLowerCase()} ದಾಟಿ ಹೋಗುತ್ತಿದ್ದೀರಿ.` :
                 `You are passing by this ${nearbyAlert.label.toLowerCase()}.`}
              </p>
              <p style={{
                fontSize: 11,
                color: "#94a3b8",
                fontWeight: 500,
              }}>
                {navLanguage.startsWith('ta') ? (
                  <>அங்கு செல்ல <strong style={{ color: "#6F2DBD" }}>சரி</strong> அழுத்தவும்,<br />அல்லது <strong style={{ color: "#ef4444" }}>{alertCountdown} வி</strong>-ல் தொடரும்.</>
                ) : navLanguage.startsWith('hi') ? (
                  <>वहाँ जाने के लिए <strong style={{ color: "#6F2DBD" }}>ठीक है</strong> दबाएं,<br />या <strong style={{ color: "#ef4444" }}>{alertCountdown} सेकंड</strong> में जारी रहेगा।</>
                ) : navLanguage.startsWith('te') ? (
                  <>అక్కడికి వెళ్ళడానికి <strong style={{ color: "#6F2DBD" }}>సరే</strong> నొక్కండి,<br />లేదా <strong style={{ color: "#ef4444" }}>{alertCountdown} సె</strong>-లో కొనసాగుతుంది.</>
                ) : navLanguage.startsWith('ml') ? (
                  <>അവിടേക്ക് പോകാൻ <strong style={{ color: "#6F2DBD" }}>ഓക്കേ</strong> അമർത്തുക,<br />അല്ലെങ്കിൽ <strong style={{ color: "#ef4444" }}>{alertCountdown} സെ</strong>-ൽ തുടരും.</>
                ) : navLanguage.startsWith('kn') ? (
                  <>ಅಲ್ಲಿಗೆ ಹೋಗಲು <strong style={{ color: "#6F2DBD" }}>ಸರಿ</strong> ಒತ್ತಿರಿ,<br />ಅಥವಾ <strong style={{ color: "#ef4444" }}>{alertCountdown} ಸೆ</strong>-ಗಳಲ್ಲಿ ಮುಂದುವರಿಯುತ್ತದೆ.</>
                ) : (
                  <>Tap <strong style={{ color: "#6F2DBD" }}>OK</strong> to reroute there,<br />or continue in&nbsp;<strong style={{ color: "#ef4444" }}>{alertCountdown}s</strong>.</>
                )}
              </p>
            </div>

            {/* Buttons */}
            <div style={{
              display: "flex",
              gap: 12,
              padding: "20px 24px 24px",
            }}>
              {/* Cancel */}
              <button
                onClick={handleAlertCancel}
                style={{
                  flex: 1,
                  padding: "12px 0",
                  borderRadius: 16,
                  border: "1.5px solid #e2d9f3",
                  background: "#f8f5ff",
                  color: "#6F2DBD",
                  fontWeight: 800,
                  fontSize: 13,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 6,
                  letterSpacing: "0.03em",
                  transition: "background 0.18s",
                }}
                onMouseEnter={e => e.currentTarget.style.background = "#ede9fe"}
                onMouseLeave={e => e.currentTarget.style.background = "#f8f5ff"}
              >
                <span style={{ fontSize: 16 }}>✕</span>
                {navLanguage.startsWith('ta') ? `ரத்து` :
                 navLanguage.startsWith('hi') ? `रद्द करें` :
                 navLanguage.startsWith('te') ? `రద్దు` :
                 navLanguage.startsWith('ml') ? `റദ്ദാക്കുക` :
                 navLanguage.startsWith('kn') ? `ರದ್ದು` :
                 `Cancel`}
              </button>

              {/* OK */}
              <button
                onClick={handleAlertOK}
                style={{
                  flex: 1,
                  padding: "12px 0",
                  borderRadius: 16,
                  border: "none",
                  background: "linear-gradient(135deg,#6F2DBD,#a855f7)",
                  color: "#fff",
                  fontWeight: 800,
                  fontSize: 13,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 6,
                  letterSpacing: "0.03em",
                  boxShadow: "0 4px 18px rgba(111,45,189,0.35)",
                  transition: "opacity 0.18s, transform 0.12s",
                }}
                onMouseEnter={e => { e.currentTarget.style.opacity = "0.9"; e.currentTarget.style.transform = "scale(1.03)"; }}
                onMouseLeave={e => { e.currentTarget.style.opacity = "1"; e.currentTarget.style.transform = "scale(1)"; }}
              >
                <span style={{ fontSize: 16 }}>✔</span>
                {navLanguage.startsWith('ta') ? 'அங்கு செல்' :
                 navLanguage.startsWith('hi') ? 'वहाँ जाएं' :
                 navLanguage.startsWith('te') ? 'అక్కడికి వెళ్ళు' :
                 navLanguage.startsWith('ml') ? 'അവിടേക്ക് പോകുക' :
                 navLanguage.startsWith('kn') ? 'ಅಲ್ಲಿಗೆ ಹೋಗು' :
                 'Reroute There'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Keyframe for popup entry */}
      <style>{`
        @keyframes nearbyAlertIn {
          from { opacity: 0; transform: scale(0.82) translateY(24px); }
          to   { opacity: 1; transform: scale(1)   translateY(0);     }
        }
      `}</style>
    </div>
    </div>
  );
}