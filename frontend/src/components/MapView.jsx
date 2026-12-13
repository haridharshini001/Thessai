import React, { useMemo, useCallback, useState, useEffect } from "react";
import { GoogleMap, useJsApiLoader, Marker, Polyline, InfoWindow, Circle, DirectionsRenderer } from "@react-google-maps/api";
import { Loader2 } from "lucide-react";
import { useTheme } from "@/lib/ThemeProvider";
import { GOOGLE_MAPS_DARK_STYLE, GOOGLE_MAPS_PREMIUM_LIGHT } from "@/lib/MapStyles";
import { GOOGLE_MAPS_LOADER_OPTIONS } from "@/lib/googleMapsConfig";

const CATEGORY_COLORS = {
  restaurant: "#F59E0B",
  hotel: "#6366F1",
  hospital: "#EF4444",
  fuel: "#10B981",
  ev_charging: "#14B8A6",
  park: "#22C55E",
  shopping: "#EC4899",
  entertainment: "#8B5CF6",
  clinic: "#F43F5E",
  restroom: "#64748B",
};


export function MapView({
  center = [20.5937, 78.9629],
  zoom = 5,
  markers = [],
  routes = [],
  facilities = [],
  waypoints = [],
  className = "",
  style = {},
  isNavigating = false,
  vehicleType = "car",
  userLocation,
  userAccuracy,
  directionsResponse,
  onDirectionsChanged,
  onSelectRoute,
}) {
  const { theme } = useTheme();
  const { isLoaded: jsApiLoaded } = useJsApiLoader(GOOGLE_MAPS_LOADER_OPTIONS);

  // Fallback: if Google Maps was loaded via index.html <script> tag,
  // window.google will be available even if useJsApiLoader is stuck.
  const [windowGoogleReady, setWindowGoogleReady] = useState(
    typeof window !== 'undefined' && !!window.google?.maps
  );
  useEffect(() => {
    if (windowGoogleReady) return;
    const interval = setInterval(() => {
      if (window.google?.maps) {
        setWindowGoogleReady(true);
        clearInterval(interval);
      }
    }, 100);
    return () => clearInterval(interval);
  }, [windowGoogleReady]);

  const isLoaded = jsApiLoaded || windowGoogleReady;

  const [map, setMap] = useState(null);
  const rendererRef = React.useRef(null);

  const onLoad = useCallback(function callback(map) {
    setMap(map);
  }, []);

  const onUnmount = useCallback(function callback(map) {
    setMap(null);
  }, []);

  const mapCenter = useMemo(() => {
    if (center && Array.isArray(center)) return { lat: center[0], lng: center[1] };
    return center; // Assume it's already an object if not array
  }, [center]);

  const [activeFacility, setActiveFacility] = useState(null);
  const [activeMarker, setActiveMarker] = useState(null);

  // 5. Auto zoom map to fit the route after loading
  useEffect(() => {
    if (!map) return;

    let bounds = new window.google.maps.LatLngBounds();
    let hasBounds = false;

    routes.forEach((r) => {
      let routePath = r.waypoints || r.coordinates || [];
      if (!Array.isArray(routePath)) return;

      routePath.forEach(coord => {
        if (Array.isArray(coord) && coord.length === 2 && coord[0] != null && coord[1] != null && !isNaN(coord[0]) && !isNaN(coord[1])) {
          let lat = parseFloat(coord[0]);
          let lng = parseFloat(coord[1]);
          // 1. Convert ORS coordinates properly if needed
          if (r.isORS || (lat > 60 && lng < 40)) {
            lat = parseFloat(coord[1]);
            lng = parseFloat(coord[0]);
          }
          bounds.extend(new window.google.maps.LatLng(lat, lng));
          hasBounds = true;
        }
      });
    });

    if (isNavigating && mapCenter) {
      map.panTo(mapCenter);
      map.setZoom(18); // Close zoom for navigation
    } else if (hasBounds) {
      map.fitBounds(bounds, 50); // padding
    } else if (mapCenter) {
      map.panTo(mapCenter);
      map.setZoom(zoom || 10);
    }
  }, [routes, map, mapCenter, zoom, isNavigating]);

  if (!isLoaded) {
    return (
      <div
        className={`relative flex items-end justify-center overflow-hidden ${className}`}
        style={{ minHeight: "400px", background: theme === 'dark' ? '#1a1a2e' : '#e8edf4', ...style }}
      >
        {/* Animated road grid skeleton */}
        <svg width="100%" height="100%" style={{ position: 'absolute', inset: 0, opacity: 0.18 }}>
          {[...Array(12)].map((_, i) => (
            <line key={`h${i}`} x1="0" y1={`${i * 9}%`} x2="100%" y2={`${i * 9}%`} stroke={theme === 'dark' ? '#fff' : '#94a3b8'} strokeWidth="1" />
          ))}
          {[...Array(12)].map((_, i) => (
            <line key={`v${i}`} x1={`${i * 9}%`} y1="0" x2={`${i * 9}%`} y2="100%" stroke={theme === 'dark' ? '#fff' : '#94a3b8'} strokeWidth="1" />
          ))}
          <rect x="15%" y="30%" width="25%" height="3%" rx="4" fill={theme === 'dark' ? '#6F2DBD' : '#c4b5fd'} opacity="0.7">
            <animate attributeName="opacity" values="0.4;0.9;0.4" dur="1.8s" repeatCount="indefinite" />
          </rect>
          <rect x="55%" y="55%" width="30%" height="3%" rx="4" fill={theme === 'dark' ? '#6F2DBD' : '#c4b5fd'} opacity="0.7">
            <animate attributeName="opacity" values="0.9;0.4;0.9" dur="1.8s" repeatCount="indefinite" />
          </rect>
        </svg>
        {/* Location pins skeleton */}
        <div style={{ position: 'absolute', top: '30%', left: '25%' }}>
          <div style={{ width: 24, height: 24, borderRadius: '50% 50% 50% 0', background: '#6F2DBD', transform: 'rotate(-45deg)', boxShadow: '0 2px 8px rgba(111,45,189,0.4)' }} />
        </div>
        <div style={{ position: 'absolute', top: '55%', left: '60%' }}>
          <div style={{ width: 24, height: 24, borderRadius: '50% 50% 50% 0', background: '#ef4444', transform: 'rotate(-45deg)', boxShadow: '0 2px 8px rgba(239,68,68,0.4)' }} />
        </div>
        {/* Loading text */}
        <div style={{ position: 'relative', zIndex: 10, marginBottom: '10%', textAlign: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: 'rgba(255,255,255,0.92)', backdropFilter: 'blur(12px)', borderRadius: 16, padding: '10px 20px', boxShadow: '0 4px 20px rgba(0,0,0,0.12)' }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="10" stroke="#6F2DBD" strokeWidth="3" strokeDasharray="20 40" strokeLinecap="round"><animateTransform attributeName="transform" type="rotate" from="0 12 12" to="360 12 12" dur="0.9s" repeatCount="indefinite" /></circle></svg>
            <span style={{ fontSize: 13, fontWeight: 700, color: '#1e1b4b', letterSpacing: '0.04em' }}>Loading Map...</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <GoogleMap
      mapContainerClassName={`w-full h-full ${className}`}
      mapContainerStyle={{ minHeight: "400px", willChange: 'transform', ...style }}
      center={mapCenter}
      zoom={zoom}
      onLoad={onLoad}
      onUnmount={onUnmount}
      options={{
        disableDefaultUI: false,
        zoomControl: true,
        zoomControlOptions: {
          position: window.google?.maps?.ControlPosition?.RIGHT_CENTER
        },
        mapTypeControl: false,
        scaleControl: false,
        streetViewControl: false,
        rotateControl: false,
        fullscreenControl: false,
        styles: theme === "dark" ? GOOGLE_MAPS_DARK_STYLE : [],
        gestureHandling: 'greedy',
        clickableIcons: false,
        isFractionalZoomEnabled: true,
        minZoom: 3,
      }}
    >
      {/* Live Location Marker */}
      {userLocation && (
        <Marker
          position={{ lat: userLocation.lat, lng: userLocation.lng }}
          icon={(() => {
            const heading = userLocation.heading || 0;
            const svgWrapper = (svgContent) => `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svgContent)}`;
            
            if (!isNavigating) {
              // Premium Pulsating Dot for non-navigation mode
              const pulseSvg = `
                <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 40 40">
                  <circle cx="20" cy="20" r="8" fill="#4285F4" stroke="white" stroke-width="2" />
                  <circle cx="20" cy="20" r="12" fill="#4285F4" fill-opacity="0.2">
                    <animate attributeName="r" from="8" to="18" dur="1.5s" repeatCount="indefinite" />
                    <animate attributeName="opacity" from="0.6" to="0" dur="1.5s" repeatCount="indefinite" />
                  </circle>
                </svg>
              `;
              return {
                url: svgWrapper(pulseSvg),
                scaledSize: new window.google.maps.Size(40, 40),
                anchor: new window.google.maps.Point(20, 20)
              };
            }
            
            // Detailed Premium Vehicle Icons for Navigation
            const icons = {
              car: `
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">
                  <g transform="rotate(${heading}, 24, 24)">
                    <defs>
                      <filter id="dropshadow" x="-20%" y="-20%" width="140%" height="140%">
                        <feDropShadow dx="0" dy="2" stdDeviation="2" flood-opacity="0.3"/>
                      </filter>
                    </defs>
                    <g filter="url(#dropshadow)">
                      <rect x="14" y="10" width="20" height="32" rx="4" fill="#EA4335" stroke="#C5221F" stroke-width="1"/>
                      <path d="M 16 18 L 32 18 L 30 24 L 18 24 Z" fill="#202124"/>
                      <path d="M 16 36 L 32 36 L 30 32 L 18 32 Z" fill="#202124"/>
                      <rect x="12" y="20" width="2" height="4" rx="1" fill="#202124"/>
                      <rect x="34" y="20" width="2" height="4" rx="1" fill="#202124"/>
                      <rect x="17" y="24" width="14" height="8" rx="2" fill="#E8EAED"/>
                      <rect x="16" y="10" width="4" height="2" fill="#FDE293"/>
                      <rect x="28" y="10" width="4" height="2" fill="#FDE293"/>
                      <rect x="15" y="40" width="4" height="2" fill="#F28B82"/>
                      <rect x="29" y="40" width="4" height="2" fill="#F28B82"/>
                    </g>
                  </g>
                </svg>`,
              bike: `
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">
                  <g transform="rotate(${heading}, 24, 24)">
                    <defs>
                      <filter id="dropshadow-bike" x="-20%" y="-20%" width="140%" height="140%">
                        <feDropShadow dx="0" dy="2" stdDeviation="1.5" flood-opacity="0.3"/>
                      </filter>
                    </defs>
                    <g filter="url(#dropshadow-bike)">
                      <rect x="22" y="10" width="4" height="8" rx="2" fill="#202124"/>
                      <rect x="22" y="34" width="4" height="8" rx="2" fill="#202124"/>
                      <rect x="20" y="16" width="8" height="20" rx="3" fill="#34A853" stroke="#188038" stroke-width="1"/>
                      <path d="M 14 20 L 34 20" stroke="#202124" stroke-width="2" stroke-linecap="round"/>
                      <circle cx="14" cy="20" r="1.5" fill="#202124"/>
                      <circle cx="34" cy="20" r="1.5" fill="#202124"/>
                      <rect x="21" y="24" width="6" height="10" rx="2" fill="#202124"/>
                      <rect x="23" y="10" width="2" height="1" fill="#FDE293"/>
                      <rect x="23" y="41" width="2" height="1" fill="#EA4335"/>
                    </g>
                  </g>
                </svg>`,
              bus: `
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">
                  <g transform="rotate(${heading}, 24, 24)">
                    <defs>
                      <filter id="dropshadow-bus" x="-20%" y="-20%" width="140%" height="140%">
                        <feDropShadow dx="0" dy="2" stdDeviation="2.5" flood-opacity="0.4"/>
                      </filter>
                    </defs>
                    <g filter="url(#dropshadow-bus)">
                      <rect x="12" y="4" width="24" height="40" rx="3" fill="#FBBC04" stroke="#F29900" stroke-width="1.5"/>
                      <rect x="14" y="6" width="20" height="4" rx="1" fill="#202124"/>
                      <rect x="14" y="38" width="20" height="3" rx="1" fill="#202124"/>
                      <rect x="20" y="14" width="8" height="6" rx="1" fill="#FFF"/>
                      <rect x="20" y="26" width="8" height="6" rx="1" fill="#FFF"/>
                      <rect x="10" y="7" width="2" height="4" rx="1" fill="#202124"/>
                      <rect x="36" y="7" width="2" height="4" rx="1" fill="#202124"/>
                      <rect x="14" y="4" width="4" height="2" fill="#FFF"/>
                      <rect x="30" y="4" width="4" height="2" fill="#FFF"/>
                      <rect x="14" y="42" width="4" height="2" fill="#EA4335"/>
                      <rect x="30" y="42" width="4" height="2" fill="#EA4335"/>
                    </g>
                  </g>
                </svg>`,
              bicycle: `
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">
                  <g transform="rotate(${heading}, 24, 24)">
                     <defs>
                      <filter id="dropshadow-cycle" x="-20%" y="-20%" width="140%" height="140%">
                        <feDropShadow dx="0" dy="1" stdDeviation="1" flood-opacity="0.3"/>
                      </filter>
                    </defs>
                    <g filter="url(#dropshadow-cycle)">
                      <rect x="23" y="8" width="2" height="10" rx="1" fill="#202124"/>
                      <rect x="23" y="32" width="2" height="10" rx="1" fill="#202124"/>
                      <path d="M 24 18 L 24 32" stroke="#4285F4" stroke-width="2"/>
                      <path d="M 24 26 L 20 28 M 24 26 L 28 28" stroke="#4285F4" stroke-width="2"/>
                      <path d="M 18 16 L 30 16" stroke="#202124" stroke-width="2" stroke-linecap="round"/>
                      <ellipse cx="24" cy="31" rx="2.5" ry="4" fill="#202124"/>
                      <circle cx="24" cy="24" r="4.5" fill="#4285F4"/>
                      <path d="M 19 26 Q 24 21 29 26" stroke="#202124" stroke-width="2.5" fill="none" stroke-linecap="round"/>
                    </g>
                  </g>
                </svg>`,
              walk: `
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">
                  <g transform="rotate(${heading}, 24, 24)">
                    <defs>
                      <filter id="dropshadow-walk" x="-20%" y="-20%" width="140%" height="140%">
                        <feDropShadow dx="0" dy="1" stdDeviation="1" flood-opacity="0.3"/>
                      </filter>
                    </defs>
                    <g filter="url(#dropshadow-walk)">
                      <rect x="14" y="22" width="20" height="7" rx="3.5" fill="#1967D2"/>
                      <circle cx="24" cy="20" r="5" fill="#F6AE2D"/>
                      <circle cx="15" cy="25" r="3.5" fill="#1967D2"/>
                      <circle cx="33" cy="25" r="3.5" fill="#1967D2"/>
                    </g>
                  </g>
                </svg>`
            };
            
            return {
              url: svgWrapper(icons[vehicleType] || icons.car),
              scaledSize: new window.google.maps.Size(48, 48),
              anchor: new window.google.maps.Point(24, 24)
            };
          })()}
          zIndex={100}
          clickable={false}
        />
      )}

      {/* Accuracy Circle */}
      {userLocation && userAccuracy && (
        <Circle
          center={{ lat: userLocation.lat, lng: userLocation.lng }}
          radius={userAccuracy}
          options={{
            fillColor: '#4285F4',
            fillOpacity: 0.1,
            strokeColor: '#4285F4',
            strokeOpacity: 0.3,
            strokeWeight: 1,
            clickable: false,
            zIndex: 40,
          }}
        />
      )}

      {/* Waypoint (Intermediate Stop) Markers */}
      {waypoints && waypoints.map((wp, i) => (
        <Marker
          key={`waypoint-${i}`}
          position={{ lat: wp.lat, lng: wp.lng }}
          icon={{
            path: window.google.maps.SymbolPath.CIRCLE,
            fillColor: '#6F2DBD',
            fillOpacity: 1,
            strokeColor: '#fff',
            strokeWeight: 2,
            scale: 10,
          }}
          zIndex={80}
          onClick={() => setActiveMarker({ lat: wp.lat, lng: wp.lng, popup: `Stop ${i + 1}${wp.name ? `: ${wp.name}` : ''}` })}
        >
          {activeMarker && activeMarker.lat === wp.lat && activeMarker.lng === wp.lng && (
            <InfoWindow
              position={{ lat: wp.lat, lng: wp.lng }}
              onCloseClick={() => setActiveMarker(null)}
            >
              <div className="text-xs font-bold text-slate-700">
                Stop {i + 1}{wp.name ? `: ${wp.name}` : ''}
              </div>
            </InfoWindow>
          )}
        </Marker>
      ))}

      {/* Markers */}
      {markers.map((m, i) => {
        const isUserLoc = userLocation && Math.abs(m.lat - userLocation.lat) < 0.0001 && Math.abs(m.lng - userLocation.lng) < 0.0001;
        const isMyLocation = m.popup === "My Location";
        if (isUserLoc || isMyLocation) return null;

        return (
          <Marker
            key={`marker-${i}`}
            position={{ lat: m.lat, lng: m.lng }}
            onClick={() => setActiveMarker(m)}
          >
            {activeMarker === m && m.popup && (
              <InfoWindow onCloseClick={() => setActiveMarker(null)}>
                <div className="text-sm font-medium text-black">{m.popup}</div>
              </InfoWindow>
            )}
          </Marker>
        );
      })}

      {/* Alternative Routes (Static Polylines) */}
      {routes.map((r, i) => {
        if (r.isSelected && directionsResponse) return null;

        let routeCoordinates = [];
        if (r.polyline && typeof r.polyline === 'string') {
          routeCoordinates = r.polyline.split(',').map(coord => {
            const [lat, lng] = coord.trim().split(' ');
            return { lat: parseFloat(lat), lng: parseFloat(lng) };
          });
        } else {
          let routePath = r.waypoints || r.coordinates || [];
          if (!Array.isArray(routePath)) routePath = [];
          routeCoordinates = routePath
            .filter(c => Array.isArray(c) && c.length === 2 && c[0] != null && c[1] != null && !isNaN(c[0]) && !isNaN(c[1]))
            .map(coord => {
              if (r.isORS || (coord[0] > 60 && coord[1] < 40)) {
                return { lat: parseFloat(coord[1]), lng: parseFloat(coord[0]) };
              }
              return { lat: parseFloat(coord[0]), lng: parseFloat(coord[1]) };
            });
        }

        return routeCoordinates?.length > 0 ? (
          <React.Fragment key={`alt-route-${i}`}>
            <Polyline
              path={routeCoordinates}
              onClick={() => onSelectRoute && onSelectRoute(r.destId, r.routeIdx)}
              options={{
                strokeColor: r.color || "blue",
                strokeWeight: r.isSelected ? 8 : 5,
                strokeOpacity: r.isSelected ? 0.8 : 0.3,
                zIndex: r.isSelected ? 100 : 10,
                clickable: true
              }}
            />
          </React.Fragment>
        ) : null;
      })}

      {/* Active Draggable Route */}
      {(() => {
        const activeRoute = routes.find(r => r.isSelected);
        if (activeRoute && directionsResponse) {
          return (
            <DirectionsRenderer
              key={`active-dir-${activeRoute.id}`}
              directions={directionsResponse}
              options={{
                draggable: true,
                preserveViewport: true,
                suppressMarkers: true,
                polylineOptions: {
                  strokeColor: activeRoute.color || "#6F2DBD",
                  strokeWeight: 40,
                  strokeOpacity: 0.5,
                  zIndex: 9999,
                  clickable: true,
                }
              }}
              onLoad={renderer => {
                console.log("DirectionsRenderer loaded");
                rendererRef.current = renderer;
              }}
              onDirectionsChanged={() => {
                if (onDirectionsChanged && rendererRef.current) {
                  const result = rendererRef.current.getDirections();
                  if (result) {
                    onDirectionsChanged(result);
                  }
                }
              }}
            />
          );
        }
        return null;
      })()}

      {/* Facilities */}
      {facilities.map((f, i) => (
        <Marker
          key={`fac-${i}`}
          position={{ lat: f.lat, lng: f.lng }}
          icon={{
            path: window.google.maps.SymbolPath.CIRCLE,
            fillColor: CATEGORY_COLORS[f.category] || "#64748B",
            fillOpacity: 0.8,
            strokeWeight: 0,
            scale: 6,
          }}
          onClick={() => setActiveFacility(f)}
          zIndex={20}
        >
          {activeFacility === f && (
            <InfoWindow
              position={{ lat: f.lat, lng: f.lng }}
              onCloseClick={() => setActiveFacility(null)}
            >
              <div className="text-sm p-1 min-w-[140px]">
                <strong className="block text-slate-800">{f.name}</strong>
                <span className="text-xs text-slate-500 capitalize">{f.category}</span>
                {f.rating && <span className="text-xs text-yellow-600 ml-1">⭐ {f.rating}</span>}
                {f.address && <p className="text-xs text-slate-400 mt-1">{f.address}</p>}
                <p className="text-xs text-purple-600 font-bold mt-1">
                  {f.distance ? `${Number(f.distance).toFixed(1)} km away` : ''}
                </p>
              </div>
            </InfoWindow>
          )}
        </Marker>
      ))}
    </GoogleMap>
  );
}
