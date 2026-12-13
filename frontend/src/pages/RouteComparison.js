import { useState, useEffect, useCallback, useRef } from "react";
import { useGeolocation } from "@/hooks/useGeolocation";
import { useNearbySearch } from "@/hooks/useNearbySearch";
import { db } from "../firebase";
import { collection, addDoc, onSnapshot } from "firebase/firestore";
import { useAuth } from "@/contexts/AuthContext";
import polyline from "@mapbox/polyline";
import { MapView } from "@/components/MapView.jsx";

// Emission factors (kg CO2/km) — mirrors backend
const EMISSION_FACTORS = {
  car: 0.21, suv: 0.28, bus: 0.089, train: 0.041,
  flight: 0.255, motorcycle: 0.103, bike: 0.103, ev: 0.053,
  bicycle: 0.0, walk: 0.0,
};

const FUEL_COST_PER_KM = {
  car: 7.5, suv: 9.5, bus: 2.5, motorcycle: 3.5,
  bike: 3.5, ev: 1.5, bicycle: 0, walk: 0,
};

const MODE_MAPPING = {
  car: "DRIVE", bus: "TRANSIT", bike: "TWO_WHEELER",
  motorcycle: "TWO_WHEELER", bicycle: "BICYCLE", walk: "WALK", ev: "DRIVE",
};

const ROUTE_TEMPLATES = [
  { label: "Fastest Route", routing: "TRAFFIC_AWARE_OPTIMAL", color: "#4682B4" },
  { label: "Eco Route",     routing: "FUEL_EFFICIENT",        color: "#22C55E" },
];

/**
 * Google Maps-style Route Comparison Page
 * Uses real Google Routes API (v2) for accurate distances & durations.
 */
export default function RouteComparison() {
  const { currentUser } = useAuth();
  const [origin, setOrigin] = useState("");
  const [destination, setDestination] = useState("");
  const [vehicleType, setVehicleType] = useState("car");
  const [routes, setRoutes] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selectedRouteIdx, setSelectedRouteIdx] = useState(0);
  const [liveRoutes, setLiveRoutes] = useState([]);

  const [radius, setRadius] = useState(5);
  const [nearbyCategory, setNearbyCategory] = useState("restaurant");
  const [showNearby, setShowNearby] = useState(false);

  const { location: userLocation, getLocationOnce: getUserLocation } = useGeolocation();
  const { nearbyPlaces, searchByCategory: fetchNearbyPlaces } = useNearbySearch();

  const fetchAbortRef = useRef(null);

  // ============= REALTIME FIRESTORE LISTENER =============
  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, "routes"),
      (snapshot) => {
        const routesData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setLiveRoutes(routesData);
      },
      (error) => { console.error("Realtime routes error:", error); }
    );
    return () => unsubscribe();
  }, []);

  // ============= GEOCODE HELPER =============
  const geocodeAddress = useCallback((address) => {
    return new Promise((resolve, reject) => {
      if (!address || !address.trim()) { reject(new Error("Empty address")); return; }
      if (typeof window.google === "undefined" || !window.google.maps?.Geocoder) {
        reject(new Error("Map services initializing.")); return;
      }
      const geocoder = new window.google.maps.Geocoder();
      geocoder.geocode({ address }, (results, status) => {
        if (status === "OK" && results[0]) {
          resolve({
            lat: results[0].geometry.location.lat(),
            lng: results[0].geometry.location.lng(),
            name: results[0].formatted_address,
          });
        } else {
          reject(new Error(`Could not find "${address}".`));
        }
      });
    });
  }, []);

  // ============= FETCH ROUTES (Google Routes API v2) =============
  const handleFetchRoutes = useCallback(async () => {
    if (!origin.trim() || !destination.trim()) {
      setError("Please enter both origin and destination");
      return;
    }

    if (fetchAbortRef.current) fetchAbortRef.current.abort();
    const abortController = new AbortController();
    fetchAbortRef.current = abortController;

    setLoading(true);
    setError(null);

    try {
      const [originCoords, destCoords] = await Promise.all([
        geocodeAddress(origin),
        geocodeAddress(destination),
      ]);

      if (abortController.signal.aborted) return;

      const apiKey = process.env.REACT_APP_GOOGLE_MAPS_API_KEY || "AIzaSyD9vpFF9dPNFg3_KrIzYhIr-r4IiIUwNTQ";
      const travelMode = MODE_MAPPING[vehicleType] || "DRIVE";

      const originPoint = {
        location: { latLng: { latitude: originCoords.lat, longitude: originCoords.lng } }
      };
      const destPoint = {
        location: { latLng: { latitude: destCoords.lat, longitude: destCoords.lng } }
      };

      // Fetch both Fastest and Eco route options
      const routeResults = await Promise.all(
        ROUTE_TEMPLATES.map(async (template, idx) => {
          const body = {
            origin: originPoint,
            destination: destPoint,
            travelMode: travelMode,
            routingPreference: template.routing,
            computeAlternativeRoutes: false,
            languageCode: "en-IN",
          };

          try {
            const resp = await fetch("https://routes.googleapis.com/directions/v2:computeRoutes", {
              method: "POST",
              signal: abortController.signal,
              headers: {
                "Content-Type": "application/json",
                "X-Goog-Api-Key": apiKey,
                "X-Goog-FieldMask": "routes.polyline,routes.duration,routes.distanceMeters,routes.legs,routes.description",
              },
              body: JSON.stringify(body),
            });
            const data = await resp.json();

            if (data?.routes?.[0]) {
              const route = data.routes[0];
              const encodedStr = route.polyline?.encodedPolyline;
              let waypoints = [];
              if (encodedStr) {
                try { waypoints = polyline.decode(encodedStr); } catch (_) {}
              }

              let totalDistMeters = 0;
              let totalDurSec = 0;
              if (route.legs) {
                route.legs.forEach(leg => {
                  totalDistMeters += (leg.distanceMeters || 0);
                  totalDurSec += parseInt(leg.duration?.replace("s", "") || leg.staticDuration?.replace("s", "") || 0);
                });
              }

              const distKm = parseFloat((totalDistMeters / 1000).toFixed(2));
              const durMin = Math.round(totalDurSec / 60);
              const carbon = parseFloat((distKm * (EMISSION_FACTORS[vehicleType] || 0.21)).toFixed(2));
              const fuelCost = Math.round(distKm * (FUEL_COST_PER_KM[vehicleType] || 6.5));

              return {
                id: `route_${idx + 1}`,
                name: template.label,
                distance_km: distKm,
                duration_min: durMin,
                fuel_cost: fuelCost,
                toll_cost: 0,
                total_cost: fuelCost,
                carbon_kg: carbon,
                traffic: "real-time",
                is_scenic: false,
                has_toll: false,
                advantages: [
                  `${distKm} km via Google Maps`,
                  `~${durMin} min travel time`,
                  `₹${carbon} kg CO₂ emissions`,
                ],
                disadvantages: [],
                waypoints: waypoints,
                coordinates: waypoints,
                color: template.color,
                vehicle_type: vehicleType,
              };
            }
          } catch (e) {
            if (e.name !== "AbortError") console.error(`Route ${idx + 1} fetch error:`, e);
          }
          return null;
        })
      );

      if (abortController.signal.aborted) return;

      const validRoutes = routeResults.filter(Boolean);
      if (validRoutes.length === 0) {
        setError("No routes found. Please check your locations.");
        setRoutes(null);
        return;
      }

      const routesData = {
        origin:      { name: originCoords.name || origin, lat: originCoords.lat, lng: originCoords.lng },
        destination: { name: destCoords.name || destination, lat: destCoords.lat, lng: destCoords.lng },
        routes: validRoutes,
      };

      setRoutes(routesData);
      setSelectedRouteIdx(0);

      // Save to Firestore
      if (validRoutes.length > 0) {
        const primary = validRoutes[0];
        try {
          await addDoc(collection(db, "routes"), {
            source:      origin,
            destination: destination,
            distance:    `${primary.distance_km} km`,
            duration:    `${primary.duration_min} mins`,
            status:      "active",
            timestamp:   new Date(),
            user_email:  currentUser?.email || null,
          });
        } catch (err) {
          console.error("Firestore save error:", err);
        }
      }
    } catch (err) {
      if (err.name !== "AbortError") {
        console.error("Route comparison error:", err);
        setError(err.message || "Failed to fetch routes. Please try again.");
        setRoutes(null);
      }
    } finally {
      if (!abortController.signal.aborted) setLoading(false);
    }
  }, [origin, destination, vehicleType, geocodeAddress, currentUser]);

  // ============= LOCATION =============
  const handleGetLocation = useCallback(() => {
    getUserLocation();
    setShowNearby(true);
  }, [getUserLocation]);

  useEffect(() => {
    if (showNearby && userLocation && nearbyCategory) {
      fetchNearbyPlaces(userLocation.lat, userLocation.lng, radius, [nearbyCategory]);
    }
  }, [showNearby, userLocation, nearbyCategory, radius, fetchNearbyPlaces]);

  const handleSelectPlace = useCallback((place) => {
    setDestination(place.name);
    setShowNearby(false);
  }, []);

  // ============= COMPUTED VALUES =============
  const mapCenter = routes
    ? [(routes.origin.lat + routes.destination.lat) / 2, (routes.origin.lng + routes.destination.lng) / 2]
    : userLocation
    ? [userLocation.lat, userLocation.lng]
    : [20.5937, 78.9629];

  const mapZoom = routes ? 8 : userLocation ? 12 : 5;
  const selectedRoute = routes && selectedRouteIdx !== null ? routes.routes[selectedRouteIdx] : null;
  // Inline emission comparison (previously from useCarbonCalculation)
  const emissionComparison = selectedRoute ? {
    car: (selectedRoute.distance_km * 0.21).toFixed(2),
    bus: (selectedRoute.distance_km * 0.089).toFixed(2),
    bicycle: "0.00",
  } : null;

  const formatDuration = (minutes) => {
    if (!minutes) return "N/A";
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return h > 0 ? `${h}h ${m}m` : `${m}m`;
  };

  const formatDistance = (km) => {
    if (!km) return "N/A";
    return `${Number(km).toFixed(1)} km`;
  };

  // ============= RENDER =============
  return (
    <div className="pt-16 h-screen w-full overflow-hidden bg-[#f5f7f6] text-slate-900">
      <div className="flex h-full flex-col md:flex-row">

        {/* =========================================================
            LEFT CONTROL PANEL
        ========================================================= */}
        <aside
          className="
            order-2 md:order-1
            w-full md:w-[420px] lg:w-[440px]
            h-[58vh] md:h-full
            relative z-20
            overflow-y-auto
            bg-white
            border-r border-slate-200
            shadow-[8px_0_35px_rgba(15,23,42,0.06)]
          "
        >
          <div className="p-5 md:p-6">

            {/* Header */}
            <div className="flex items-start justify-between mb-6">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#17221b] shadow-sm">
                    <Route
                      className="h-4.5 w-4.5 text-[#d6f58a]"
                      strokeWidth={1.8}
                    />
                  </div>

                  <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#718176]">
                    TheesAI Navigation
                  </span>
                </div>

                <h1 className="font-outfit text-2xl md:text-3xl font-semibold tracking-tight text-[#17221b]">
                  Compare routes
                </h1>

                <p className="mt-1 text-sm text-slate-500">
                  Find the best balance between time, cost and emissions.
                </p>
              </div>

              <div className="hidden sm:flex items-center gap-1.5 rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                  Live
                </span>
              </div>
            </div>

            {/* =====================================================
                SEARCH CARD
            ===================================================== */}
            <div className="rounded-[24px] border border-slate-200 bg-[#fbfcfb] p-4 shadow-sm">

              <div className="relative">

                {/* Connector line */}
                <div className="absolute left-[19px] top-[38px] bottom-[38px] w-px bg-slate-200" />

                {/* Origin */}
                <div className="relative flex items-center gap-3">
                  <div className="relative z-10 flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full border-4 border-white bg-[#17221b] shadow-sm">
                    <div className="h-2.5 w-2.5 rounded-full bg-[#d6f58a]" />
                  </div>

                  <input
                    type="text"
                    placeholder="Starting point"
                    value={origin}
                    onChange={e => setOrigin(e.target.value)}
                    onKeyDown={e =>
                      e.key === "Enter" && handleFetchRoutes()
                    }
                    className="
                      h-14 w-full rounded-2xl
                      border border-slate-200
                      bg-white px-4
                      text-sm font-medium text-slate-800
                      outline-none
                      transition-all
                      placeholder:text-slate-400
                      focus:border-[#9bbd6b]
                      focus:ring-4 focus:ring-[#d6f58a]/20
                    "
                  />
                </div>

                {/* Destination */}
                <div className="relative mt-3 flex items-center gap-3">
                  <div className="relative z-10 flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full border-4 border-white bg-[#d6f58a] shadow-sm">
                    <div className="h-2.5 w-2.5 rounded-full bg-[#17221b]" />
                  </div>

                  <input
                    type="text"
                    placeholder="Where are you going?"
                    value={destination}
                    onChange={e => setDestination(e.target.value)}
                    onKeyDown={e =>
                      e.key === "Enter" && handleFetchRoutes()
                    }
                    className="
                      h-14 w-full rounded-2xl
                      border border-slate-200
                      bg-white px-4
                      text-sm font-medium text-slate-800
                      outline-none
                      transition-all
                      placeholder:text-slate-400
                      focus:border-[#9bbd6b]
                      focus:ring-4 focus:ring-[#d6f58a]/20
                    "
                  />
                </div>
              </div>

              {/* Vehicle selector */}
              <div className="mt-5">
                <div className="mb-2.5 flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
                    Travel mode
                  </span>

                  <span className="text-[10px] font-medium capitalize text-slate-400">
                    {vehicleType}
                  </span>
                </div>

                <div className="flex flex-wrap gap-2">
                  {Object.keys(MODE_MAPPING).map(mode => {
                    const active = vehicleType === mode;

                    return (
                      <button
                        key={mode}
                        onClick={() => setVehicleType(mode)}
                        className={`
                          rounded-xl px-3 py-2
                          text-[11px] font-semibold capitalize
                          border transition-all duration-200
                          ${
                            active
                              ? "border-[#17221b] bg-[#17221b] text-[#d6f58a] shadow-md"
                              : "border-slate-200 bg-white text-slate-500 hover:border-slate-300 hover:bg-slate-50"
                          }
                        `}
                      >
                        {mode}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Search button */}
              <button
                onClick={handleFetchRoutes}
                disabled={loading}
                className="
                  mt-5 flex h-14 w-full
                  items-center justify-center gap-3
                  rounded-2xl
                  bg-[#17221b]
                  text-sm font-bold text-white
                  shadow-[0_8px_25px_rgba(23,34,27,0.18)]
                  transition-all duration-200
                  hover:bg-[#26352b]
                  hover:shadow-[0_10px_30px_rgba(23,34,27,0.25)]
                  active:scale-[0.99]
                  disabled:cursor-not-allowed
                  disabled:opacity-60
                "
              >
                {loading ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                    <span>Finding the best routes...</span>
                  </>
                ) : (
                  <>
                    <Route className="h-4 w-4" />
                    <span>Compare routes</span>
                  </>
                )}
              </button>
            </div>

            {/* Error */}
            {error && (
              <div className="mt-4 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4">
                <div className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-red-100">
                  <span className="text-sm">!</span>
                </div>

                <div>
                  <p className="text-xs font-bold text-red-800">
                    Unable to find route
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-red-600">
                    {error}
                  </p>
                </div>
              </div>
            )}

            {/* =====================================================
                ROUTE RESULTS
            ===================================================== */}
            {routes && routes.routes.length > 0 && (
              <section className="mt-7">

                <div className="mb-3 flex items-end justify-between">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">
                      Available routes
                    </p>

                    <h2 className="mt-1 text-lg font-semibold tracking-tight text-[#17221b]">
                      Choose your journey
                    </h2>
                  </div>

                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold text-slate-500">
                    {routes.routes.length} options
                  </span>
                </div>

                <div className="space-y-3">
                  {routes.routes.map((r, i) => {
                    const selected = selectedRouteIdx === i;

                    return (
                      <button
                        key={r.id}
                        onClick={() => setSelectedRouteIdx(i)}
                        className={`
                          group w-full rounded-[22px] border p-4 text-left
                          transition-all duration-200
                          ${
                            selected
                              ? "border-[#17221b] bg-[#17221b] shadow-[0_12px_30px_rgba(23,34,27,0.18)]"
                              : "border-slate-200 bg-white hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md"
                          }
                        `}
                      >

                        {/* Route title */}
                        <div className="flex items-center justify-between gap-3">

                          <div className="flex items-center gap-3">
                            <div
                              className="h-3 w-3 rounded-full ring-4 ring-white/10"
                              style={{ backgroundColor: r.color }}
                            />

                            <div>
                              <p
                                className={`text-sm font-bold ${
                                  selected
                                    ? "text-white"
                                    : "text-[#17221b]"
                                }`}
                              >
                                {r.name}
                              </p>

                              <p
                                className={`mt-0.5 text-[10px] ${
                                  selected
                                    ? "text-white/55"
                                    : "text-slate-400"
                                }`}
                              >
                                Real-time route analysis
                              </p>
                            </div>
                          </div>

                          {selected && (
                            <span className="rounded-full bg-[#d6f58a] px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider text-[#17221b]">
                              Selected
                            </span>
                          )}
                        </div>

                        {/* Stats */}
                        <div
                          className={`
                            mt-4 grid grid-cols-3
                            divide-x rounded-xl
                            ${
                              selected
                                ? "divide-white/10 bg-white/5"
                                : "divide-slate-100 bg-slate-50"
                            }
                          `}
                        >
                          <div className="px-2 py-3 text-center">
                            <p
                              className={`text-[9px] uppercase tracking-wider ${
                                selected
                                  ? "text-white/45"
                                  : "text-slate-400"
                              }`}
                            >
                              Distance
                            </p>

                            <p
                              className={`mt-1 text-sm font-bold ${
                                selected
                                  ? "text-white"
                                  : "text-[#17221b]"
                              }`}
                            >
                              {formatDistance(r.distance_km)}
                            </p>
                          </div>

                          <div className="px-2 py-3 text-center">
                            <p
                              className={`text-[9px] uppercase tracking-wider ${
                                selected
                                  ? "text-white/45"
                                  : "text-slate-400"
                              }`}
                            >
                              Duration
                            </p>

                            <p
                              className={`mt-1 text-sm font-bold ${
                                selected
                                  ? "text-white"
                                  : "text-[#17221b]"
                              }`}
                            >
                              {formatDuration(r.duration_min)}
                            </p>
                          </div>

                          <div className="px-2 py-3 text-center">
                            <p
                              className={`text-[9px] uppercase tracking-wider ${
                                selected
                                  ? "text-white/45"
                                  : "text-slate-400"
                              }`}
                            >
                              CO₂
                            </p>

                            <p
                              className={`mt-1 text-sm font-bold ${
                                selected
                                  ? "text-[#d6f58a]"
                                  : "text-emerald-600"
                              }`}
                            >
                              {r.carbon_kg} kg
                            </p>
                          </div>
                        </div>

                        {/* Bottom info */}
                        <div className="mt-3 flex items-center justify-between">
                          <div>
                            <span
                              className={`text-[10px] ${
                                selected
                                  ? "text-white/55"
                                  : "text-slate-400"
                              }`}
                            >
                              Estimated travel cost
                            </span>

                            <p
                              className={`text-sm font-bold ${
                                selected
                                  ? "text-white"
                                  : "text-[#17221b]"
                              }`}
                            >
                              ₹{r.fuel_cost}
                            </p>
                          </div>

                          <div
                            className={`
                              flex h-8 w-8 items-center justify-center rounded-full
                              transition-transform duration-200
                              ${
                                selected
                                  ? "bg-[#d6f58a] text-[#17221b]"
                                  : "bg-slate-100 text-slate-400 group-hover:translate-x-0.5"
                              }
                            `}
                          >
                            →
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            {/* =====================================================
                RECENT SEARCHES
            ===================================================== */}
            {liveRoutes.length > 0 && (
              <section className="mt-7 pb-4">

                <div className="mb-3 flex items-center justify-between">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">
                      Recent
                    </p>

                    <h3 className="mt-1 text-sm font-semibold text-[#17221b]">
                      Previous searches
                    </h3>
                  </div>

                  <div className="h-7 w-7 rounded-lg bg-slate-100 flex items-center justify-center">
                    <Route className="h-3.5 w-3.5 text-slate-400" />
                  </div>
                </div>

                <div className="space-y-1">
                  {liveRoutes.slice(0, 5).map(r => (
                    <button
                      key={r.id}
                      onClick={() => {
                        setOrigin(r.source);
                        setDestination(r.destination);
                      }}
                      className="
                        group flex w-full items-center justify-between
                        rounded-xl px-3 py-3
                        text-left
                        transition-colors
                        hover:bg-slate-50
                      "
                    >
                      <div className="min-w-0 pr-3">
                        <p className="truncate text-xs font-semibold text-slate-700 group-hover:text-[#17221b]">
                          {r.source}
                        </p>

                        <div className="my-1 h-px w-4 bg-slate-300" />

                        <p className="truncate text-xs text-slate-400">
                          {r.destination}
                        </p>
                      </div>

                      <span className="flex-shrink-0 rounded-lg bg-slate-100 px-2 py-1 text-[9px] font-semibold text-slate-500">
                        {r.distance}
                      </span>
                    </button>
                  ))}
                </div>
              </section>
            )}
          </div>
        </aside>

        {/* =========================================================
            MAP AREA
        ========================================================= */}
        <main
          className="
            order-1 md:order-2
            relative flex-1
            h-[42vh] md:h-full
            overflow-hidden
            bg-[#e9eeea]
          "
        >
          <MapView
            center={mapCenter}
            zoom={mapZoom}
            userLocation={userLocation}
            markers={[
              ...(routes?.origin
                ? [
                    {
                      lat: routes.origin.lat,
                      lng: routes.origin.lng,
                      popup: routes.origin.name,
                      isStart: true,
                    },
                  ]
                : []),

              ...(routes?.destination
                ? [
                    {
                      lat: routes.destination.lat,
                      lng: routes.destination.lng,
                      popup: routes.destination.name,
                    },
                  ]
                : []),
            ]}
            routes={
              routes
                ? routes.routes.map((r, i) => ({
                    ...r,
                    coordinates: r.waypoints || r.coordinates,
                    label: `${r.name} — ${formatDistance(
                      r.distance_km
                    )} / ${formatDuration(r.duration_min)}`,
                    isSelected: i === selectedRouteIdx,
                  }))
                : []
            }
            facilities={showNearby ? nearbyPlaces : []}
          />

          {/* =====================================================
              MAP TOP OVERLAY
          ===================================================== */}
          <div className="pointer-events-none absolute left-4 right-4 top-4 z-10 flex items-start justify-between gap-3">

            {/* Route status */}
            <div className="pointer-events-auto rounded-2xl border border-white/70 bg-white/90 px-4 py-3 shadow-[0_8px_30px_rgba(15,23,42,0.12)] backdrop-blur-xl">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />

                <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">
                  Live navigation
                </span>
              </div>

              {routes ? (
                <p className="mt-1 max-w-[260px] truncate text-sm font-semibold text-[#17221b]">
                  {routes.origin.name} → {routes.destination.name}
                </p>
              ) : (
                <p className="mt-1 text-sm font-semibold text-[#17221b]">
                  Ready to plan your journey
                </p>
              )}
            </div>

            {/* Map badge */}
            <div className="hidden sm:flex pointer-events-auto items-center gap-2 rounded-full border border-white/70 bg-white/90 px-3.5 py-2.5 shadow-lg backdrop-blur-xl">
              <MapPin className="h-3.5 w-3.5 text-[#718176]" />
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                TheesAI Maps
              </span>
            </div>
          </div>

          {/* =====================================================
              SELECTED ROUTE FLOATING SUMMARY
          ===================================================== */}
          {selectedRoute && (
            <div className="absolute bottom-5 left-4 right-4 z-10 md:left-auto md:right-5 md:w-[330px]">
              <div className="rounded-[24px] border border-white/70 bg-[#17221b]/95 p-4 text-white shadow-[0_15px_45px_rgba(15,23,42,0.28)] backdrop-blur-xl">

                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-white/45">
                      Recommended
                    </p>

                    <h3 className="mt-1 text-base font-semibold">
                      {selectedRoute.name}
                    </h3>
                  </div>

                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#d6f58a] text-[#17221b]">
                    <Route className="h-4.5 w-4.5" />
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-2">
                  <div className="rounded-xl bg-white/5 px-2 py-2.5 text-center">
                    <p className="text-[9px] text-white/40">Distance</p>
                    <p className="mt-0.5 text-xs font-bold">
                      {formatDistance(selectedRoute.distance_km)}
                    </p>
                  </div>

                  <div className="rounded-xl bg-white/5 px-2 py-2.5 text-center">
                    <p className="text-[9px] text-white/40">Time</p>
                    <p className="mt-0.5 text-xs font-bold">
                      {formatDuration(selectedRoute.duration_min)}
                    </p>
                  </div>

                  <div className="rounded-xl bg-white/5 px-2 py-2.5 text-center">
                    <p className="text-[9px] text-white/40">Cost</p>
                    <p className="mt-0.5 text-xs font-bold text-[#d6f58a]">
                      ₹{selectedRoute.fuel_cost}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

        </main>
      </div>
    </div>
  );
}