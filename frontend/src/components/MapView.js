import React, { useMemo, useCallback, useState, useEffect } from "react";
import { GoogleMap, useJsApiLoader, Marker, Polyline, InfoWindow, Circle } from "@react-google-maps/api";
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
  className = "",
  style = {},
  isNavigating = false,
  vehicleType = "car",
  userLocation,
  userAccuracy,
}) {
  const { theme } = useTheme();
  const { isLoaded } = useJsApiLoader(GOOGLE_MAPS_LOADER_OPTIONS);

  const [map, setMap] = useState(null);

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
      <div className={`flex items-center justify-center bg-slate-100 ${className}`} style={{ minHeight: "400px", ...style }}>
        <Loader2 size={32} className="animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <GoogleMap
      mapContainerClassName={`w-full h-full ${className}`}
      mapContainerStyle={{ minHeight: "400px", ...style }}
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
        scaleControl: true,
        streetViewControl: false,
        rotateControl: false,
        fullscreenControl: true,
        fullscreenControlOptions: {
          position: window.google?.maps?.ControlPosition?.RIGHT_CENTER
        },
        styles: theme === "dark" ? GOOGLE_MAPS_DARK_STYLE : []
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
            zIndex: 998,
          }}
        />
      )}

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

      {/* Routes */}
      {routes.map((r, i) => {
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

        // 6. Add safety check before rendering
        return routeCoordinates?.length > 0 ? (
          <React.Fragment key={`route-${i}`}>
            {/* 2. Render the route polyline */}
            <Polyline
              path={routeCoordinates}
              options={{
                strokeColor: r.color || "blue",
                strokeWeight: r.isNavigating
                  ? (r.isSelected ? 8 : 3)
                  : (r.isSelected === false ? 3 : 5),
                strokeOpacity: r.isNavigating
                  ? (r.isSelected ? 1.0 : 0.15)
                  : (r.isSelected === false ? 0.3 : 0.8),
                zIndex: r.isNavigating
                  ? (r.isSelected ? 100 : 1)
                  : (r.isSelected === false ? 1 : 10)
              }}
            />

            {/* 3. Add start marker (only for selected route) */}
            {r.isSelected !== false && (
              <Marker
                position={routeCoordinates[0]}
                icon={{ url: 'http://maps.google.com/mapfiles/ms/icons/green-dot.png' }}
              />
            )}

            {/* 4. Add end marker (only for selected route) */}
            {r.isSelected !== false && (
              <Marker
                position={routeCoordinates[routeCoordinates.length - 1]}
                icon={{ url: 'http://maps.google.com/mapfiles/ms/icons/red-dot.png' }}
              />
            )}
          </React.Fragment>
        ) : null;
      })}

      {/* Facilities (as CircleMarkers) */}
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
        >
          {activeFacility === f && (
            <InfoWindow onCloseClick={() => setActiveFacility(null)}>
              <div className="text-sm p-1">
                <strong>{f.name}</strong>
                <br />
                {f.category} - {f.rating} stars
                <br />
                {f.distance_km} km away
                {f.is_open ? " (Open)" : " (Closed)"}
              </div>
            </InfoWindow>
          )}
        </Marker>
      ))}
    </GoogleMap>
  );
}
