import React, { useState, useCallback, useRef } from 'react';
import { GoogleMap, useJsApiLoader, DirectionsRenderer } from '@react-google-maps/api';
import { Loader } from 'lucide-react';
import { useTheme } from '@/lib/ThemeProvider';
import { GOOGLE_MAPS_DARK_STYLE, GOOGLE_MAPS_PREMIUM_LIGHT } from '@/lib/MapStyles';
import { db } from "../../firebase";
import { collection, addDoc } from "firebase/firestore";
import { GOOGLE_MAPS_LOADER_OPTIONS } from '@/lib/googleMapsConfig';

const mapContainerStyle = {
  width: '100%',
  height: '100%',
  borderRadius: '0.75rem'
};

const defaultCenter = { lat: 20.5937, lng: 78.9629 };

const mapOptions = {
  disableDefaultUI: false,
  zoomControl: true,
  mapTypeControl: false,
  scaleControl: true,
  streetViewControl: false,
  rotateControl: false,
  fullscreenControl: true,
};

const rendererOptions = {
  polylineOptions: {
    strokeWeight: 6,
    strokeOpacity: 0.9,
  }
};

export const GoogleMapView = () => {
  const { theme } = useTheme();
  const { isLoaded } = useJsApiLoader(GOOGLE_MAPS_LOADER_OPTIONS);

  const [map, setMap] = useState(null);
  const [directionsResponse, setDirectionsResponse] = useState(null);
  const [activeRouteIndex, setActiveRouteIndex] = useState(0);
  const [isNavigating, setIsNavigating] = useState(false);

  const originRef = useRef();
  const destRef = useRef();
  const rendererRef = useRef(null);

  const calculateRoute = () => {
    if (!map) return;

    const directionsService = new window.google.maps.DirectionsService();

    // Initialize DirectionsRenderer imperatively if not exists
    if (!rendererRef.current) {
      rendererRef.current = new window.google.maps.DirectionsRenderer({
        polylineOptions: {
          strokeColor: "blue",
          strokeOpacity: 0.8,
          strokeWeight: 6
        }
      });
    }
    // Explicitly re-attach to active map to prevent StrictMode detachment bugs
    rendererRef.current.setMap(map);

    console.log("Requesting directions route...");

    directionsService.route(
      {
        origin: originRef.current.value,
        destination: destRef.current.value,
        travelMode: window.google.maps.TravelMode.DRIVING,
        provideRouteAlternatives: true,
      },
      (result, status) => {
        console.log("DirectionsService status:", status);
        console.log("DirectionsService result:", result);

        if (status === window.google.maps.DirectionsStatus.OK) {
          setDirectionsResponse(result);
          setActiveRouteIndex(0);

          // Force rendering imperatively
          rendererRef.current.setDirections(result);
          rendererRef.current.setRouteIndex(0);

          // Extract dynamic route details
          const activeRoute = result.routes[0];
          const leg = activeRoute.legs[0];
          const source = originRef.current.value || leg.start_address;
          const destination = destRef.current.value || leg.end_address;
          const distance = leg.distance.text;
          const duration = leg.duration.text;

          // Save route to Firestore
          (async () => {
            try {
              await addDoc(collection(db, "routes"), {
                source: source,
                destination: destination,
                distance: distance,
                duration: duration,
                status: "active",
                timestamp: new Date()
              });
              console.log("Route Saved");
            } catch (error) {
              console.error("Error saving route to Firestore:", error);
            }
          })();
        } else if (status === window.google.maps.DirectionsStatus.REQUEST_DENIED) {
          console.error("Error: REQUEST_DENIED. Please ensure Directions API & billing are enabled in Google Cloud.");
          alert("Directions API Request Denied. Check Google Cloud Billing/API settings.");
        } else if (status === window.google.maps.DirectionsStatus.ZERO_RESULTS) {
          console.error("Error: ZERO_RESULTS. No route exists between these fixed coordinates.");
        } else {
          console.error(`Error fetching directions: ${status}`);
          alert(`Could not fetch directions: ${status}`);
        }
      }
    );
  };

  const onLoad = useCallback(function callback(mapInstance) {
    setMap(mapInstance);
  }, []);

  const onUnmount = useCallback(function callback() {
    setMap(null);
  }, []);

  if (!isLoaded) {
    return (
      <div className="flex h-screen items-center justify-center bg-gray-50">
        <div className="flex flex-col items-center gap-2">
          <Loader size={32} className="animate-spin text-blue-500" />
          <p className="text-sm font-medium text-gray-500">Loading Google Maps...</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`flex w-full h-[85vh] min-h-[600px] p-4 gap-6 overflow-hidden premium-bg ${theme === 'dark' ? 'bg-slate-900' : ''}`} style={{ fontFamily: "'Inter', sans-serif" }}>

      {/* LEFT SIDEBAR: Controls & Routes */}
      <div className={`w-1/3 min-w-[340px] max-w-[420px] rounded-[28px] flex flex-col h-full overflow-hidden ${theme === 'dark' ? 'bg-slate-800 border-slate-700' : 'bg-white shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-200'}`}>

        {/* Input Panel */}
        <div className={`p-8 ${theme === 'dark' ? 'bg-slate-900' : 'bg-white'} border-b border-slate-100 shadow-sm z-10 shrink-0`}>
          <h2 className={`text-[24px] font-bold mb-6 tracking-tight flex items-center gap-2 ${theme === 'dark' ? 'text-white' : 'text-[#0F172A]'}`}>
            <span className="w-2 h-8 bg-[#D4AF37] rounded-full"></span>
            Directions
          </h2>

          <div className="space-y-4">
            <div className="relative">
              <label className={`text-[11px] font-bold uppercase tracking-widest block mb-1 ${theme === 'dark' ? 'text-slate-400' : 'text-[#64748B]'}`}>Origin</label>
              <input
                type="text"
                ref={originRef}
                placeholder="e.g. Chennai, Tamil Nadu"
                className={`w-full p-4 rounded-[14px] border focus:outline-none transition-all ${theme === 'dark' ? 'bg-slate-700 border-slate-600 text-white placeholder:text-slate-400' : 'bg-[#F8FAFC] border-slate-200 text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#D4AF37] focus:ring-4 focus:ring-[#D4AF37]/10'}`}
              />
            </div>
            <div className="relative">
              <label className={`text-[11px] font-bold uppercase tracking-widest block mb-1 ${theme === 'dark' ? 'text-slate-400' : 'text-[#64748B]'}`}>Destination</label>
              <input
                type="text"
                ref={destRef}
                placeholder="e.g. Salem, Tamil Nadu"
                className={`w-full p-4 rounded-[14px] border focus:outline-none transition-all ${theme === 'dark' ? 'bg-slate-700 border-slate-600 text-white placeholder:text-slate-400' : 'bg-[#F8FAFC] border-slate-200 text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#D4AF37] focus:ring-4 focus:ring-[#D4AF37]/10'}`}
              />
            </div>
            <button
              onClick={calculateRoute}
              className="w-full mt-4 bg-gradient-to-r from-[#D4AF37] to-[#B8962E] text-[#0F172A] font-bold py-4 rounded-[14px] shadow-[0_8px_20px_rgba(212,175,55,0.2)] hover:shadow-[0_10px_25px_rgba(212,175,55,0.3)] hover:brightness-105 transition-all active:scale-[0.98]"
            >
              Search Routes
            </button>
          </div>
        </div>

        {/* Routes Panel */}
        <div className={`flex-1 overflow-y-auto p-6 space-y-6 no-scrollbar ${theme === 'dark' ? 'bg-slate-800' : 'bg-[#B7D7F7]/30'}`}>
          {!directionsResponse && (
            <div className="flex flex-col items-center justify-center text-slate-400 h-full w-full">
              <span className="text-4xl mb-3">🗺️</span>
              <p className="text-sm font-medium">Enter locations to view routes.</p>
            </div>
          )}

          {directionsResponse && !isNavigating && directionsResponse.routes.map((route, index) => {
            const leg = route.legs[0];
            const isActive = index === activeRouteIndex;
            return (
              <div
                key={index}
                onClick={() => setActiveRouteIndex(index)}
                className={`p-6 rounded-[20px] cursor-pointer transition-all duration-300 border-2 ${isActive
                  ? 'border-[#D4AF37] bg-white shadow-xl scale-[1.02]'
                  : theme === 'dark'
                    ? 'border-transparent bg-slate-700 hover:border-blue-700 hover:shadow-md'
                    : 'border-transparent bg-white hover:border-slate-200 hover:shadow-lg'
                  }`}
              >
                <div className="flex justify-between items-center mb-1">
                  <span className={`font-bold text-[22px] ${isActive ? 'text-[#D4AF37]' : (theme === 'dark' ? 'text-white' : 'text-[#0F172A]')}`}>
                    {leg.duration.text}
                  </span>
                  <span className={`text-[12px] font-bold px-3 py-1.5 rounded-[12px] ${theme === 'dark' ? 'bg-slate-600 text-slate-300' : 'bg-[#B7D7F7] text-[#64748B]'}`}>
                    {leg.distance.text}
                  </span>
                </div>
                <div className={`text-[15px] font-medium mb-5 ${theme === 'dark' ? 'text-slate-400' : 'text-[#64748B]'}`}>
                  via {route.summary}
                </div>

                {/* Embedded Navigation Action */}
                {isActive && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation(); // prevent clicking card again
                      setIsNavigating(true);
                    }}
                    className={`w-full flex items-center justify-center gap-2 font-bold py-3.5 rounded-[12px] shadow-lg transition-all active:scale-[0.98] ${theme === 'dark' ? 'bg-slate-600 text-white hover:bg-slate-500' : 'bg-[#0F172A] text-white hover:bg-[#1E293B]'}`}
                  >
                    🚀 Start Navigation
                  </button>
                )}
              </div>
            );
          })}

          {directionsResponse && isNavigating && (
            <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-300">
              <div className="sticky top-0 bg-slate-50/90 backdrop-blur-sm py-2 z-10 border-b border-slate-200">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <h3 className="font-bold text-slate-800 text-[16px]">Turn-by-turn Navigation</h3>
                    <p className="text-[13px] text-slate-500 font-medium">via {directionsResponse.routes[activeRouteIndex].summary}</p>
                  </div>
                  <button
                    onClick={() => setIsNavigating(false)}
                    className="bg-red-50 text-red-600 hover:bg-red-100 font-bold px-3 py-1.5 rounded-[8px] text-[12px] transition-colors"
                  >
                    Stop
                  </button>
                </div>
              </div>
              <div className="space-y-3 pb-4">
                {directionsResponse.routes[activeRouteIndex].legs[0].steps.map((step, idx) => (
                  <div key={idx} className="flex gap-3 bg-white p-4 rounded-[12px] shadow-sm border border-slate-100">
                    <div className="flex-1">
                      <div className="text-[14px] text-slate-800 font-medium leading-relaxed" dangerouslySetInnerHTML={{ __html: step.instructions }} />
                      <div className="flex gap-2 mt-2">
                        <span className="text-[12px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-[6px]">
                          {step.distance.text}
                        </span>
                        <span className="text-[12px] font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-[6px]">
                          {step.duration.text}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* RIGHT SIDE: Map View */}
      <div className="flex-1 h-full rounded-[16px] shadow-[0_8px_30px_rgb(0,0,0,0.08)] border border-slate-200 overflow-hidden bg-white">
        <GoogleMap
          mapContainerStyle={mapContainerStyle}
          center={defaultCenter}
          zoom={6}
          onLoad={onLoad}
          options={{
            ...mapOptions,
            styles: theme === 'dark' ? GOOGLE_MAPS_DARK_STYLE : []
          }}
        >
          {/* React DirectionsRenderer wrapper was removed.
              The native window.google.maps.DirectionsRenderer is strictly utilized 
              and statically attached to the map instance in calculateRoute.
          */}
        </GoogleMap>
      </div>

    </div>
  );
};

export default GoogleMapView;
