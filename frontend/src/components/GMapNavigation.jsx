import React, { useState, useEffect, useMemo } from 'react';
import { GoogleMap, Polyline, Marker, useJsApiLoader } from '@react-google-maps/api';
import { useTheme } from '@/lib/ThemeProvider';
import { GOOGLE_MAPS_DARK_STYLE } from '@/lib/MapStyles';
import { GOOGLE_MAPS_LOADER_OPTIONS } from '@/lib/googleMapsConfig';

// Premium "Silver" Navigation Style (Hides distractions, clean roads)
const NAV_STYLES = [
  { featureType: "poi", stylers: [{ visibility: "off" }] },
  { featureType: "transit", stylers: [{ visibility: "off" }] },
  { featureType: "road", elementType: "geometry", stylers: [{ color: "#ffffff" }] },
  { featureType: "landscape", stylers: [{ color: "#f5f5f5" }] },
  { featureType: "water", stylers: [{ color: "#c9d2d4" }] },
  { featureType: "road.highway", elementType: "geometry", stylers: [{ color: "#ffeb3b" }, { visibility: "on" }] }
];


/**
 * GMapNavigation Component
 * 
 * @param {Array} destinationRoutes - Array of destinations with nested routes
 * @param {Object} userLocation - { lat, lng } of the user
 * @param {Number} userHeading - Rotation in degrees for the navigation arrow
 * @param {String} apiKey - Google Maps API Key
 */
export default function GMapNavigation({
  destinationRoutes,
  userLocation,
  userHeading = 0,
  apiKey
}) {
  const { theme } = useTheme();
  const [map, setMap] = useState(null);

  const { isLoaded } = useJsApiLoader(GOOGLE_MAPS_LOADER_OPTIONS);

  // Extract Route Data
  // Safely get the selected destination and route
  const destination = useMemo(() => destinationRoutes?.[0] || {}, [destinationRoutes]);
  const activeRoute = useMemo(() => {
    const routes = destination.routes || [];
    return routes[destination.selectedRouteIdx || 0];
  }, [destination]);

  const alternateRoutes = useMemo(() => {
    const routes = destination.routes || [];
    return routes.filter((_, i) => i !== (destination.selectedRouteIdx || 0));
  }, [destination]);

  // Track Navigation Progress (Splitting the line into Traveled vs Remaining)
  const { completedPath, remainingPath } = useMemo(() => {
    if (!userLocation || !activeRoute?.coordinates) {
      return {
        completedPath: [],
        remainingPath: activeRoute?.coordinates || []
      };
    }

    // Find closest coordinate to user to "snap" the navigation line
    let minDistance = Infinity;
    let closestIdx = 0;
    activeRoute.coordinates.forEach((coord, i) => {
      const d = Math.hypot(coord.lat - userLocation.lat, coord.lng - userLocation.lng);
      if (d < minDistance) {
        minDistance = d;
        closestIdx = i;
      }
    });

    return {
      completedPath: activeRoute.coordinates.slice(0, closestIdx + 1),
      remainingPath: activeRoute.coordinates.slice(closestIdx)
    };
  }, [userLocation, activeRoute]);

  // Smooth Camera Follow: Map pans to user as they move
  useEffect(() => {
    if (map && userLocation) {
      map.panTo(userLocation);
      // In a real device, you might also want to rotate the map:
      // map.setHeading(userHeading); 
    }
  }, [userLocation, map]);

  if (!isLoaded) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', background: '#f0f0f0' }}>
        <p>Initialising Navigation...</p>
      </div>
    );
  }

  return (
    <div style={{ position: 'relative', width: '100%', height: '100vh' }}>

      {/* 4. Navigation UI Overlay (Instructions) */}
      {destination.name && (
        <div style={{
          ...navOverlayStyle,
          backgroundColor: theme === 'dark' ? 'rgba(30, 41, 59, 0.95)' : 'rgba(255, 255, 255, 0.95)',
          color: theme === 'dark' ? '#f8fafc' : '#1a1f2c',
          borderColor: theme === 'dark' ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0,0,0,0.1)'
        }}>
          <div style={{ color: '#3b82f6', fontSize: '11px', fontWeight: 'bold', letterSpacing: '1px' }}>NAVIGATING TO</div>
          <div style={{ fontSize: '20px', fontWeight: '800', margin: '4px 0' }}>{destination.name}</div>
          <div style={{ fontSize: '14px', color: theme === 'dark' ? '#94a3b8' : '#5f6368', fontWeight: '500' }}>
            {activeRoute?.duration && <span>{activeRoute.duration} • </span>}
            {activeRoute?.distance && <span>{activeRoute.distance}</span>}
          </div>
        </div>
      )}

      <GoogleMap
        mapContainerStyle={{ width: '100%', height: '100%' }}
        onLoad={setMap}
        zoom={18} // High zoom for active driving view
        center={userLocation || (activeRoute?.coordinates?.[0] || { lat: 0, lng: 0 })}
        options={{
          disableDefaultUI: true, // Removes stock buttons for clean mobile app feel
          styles: theme === 'dark' ? GOOGLE_MAPS_DARK_STYLE : NAV_STYLES,
          tilt: 45, // Required for the 3D perspective
          gestureHandling: 'greedy'
        }}
      >
        {/* ALT ROUTES (Grey - less prominent) */}
        {alternateRoutes.map((route, idx) => (
          <Polyline
            key={`alt-${idx}`}
            path={route.coordinates}
            options={{
              strokeColor: "#BDBDBD",
              strokeWeight: 5,
              strokeOpacity: 0.6,
              zIndex: 1
            }}
          />
        ))}

        {/* COMPLETED PATH (Faded Blue - shows where you've been) */}
        {completedPath.length > 0 && (
          <Polyline
            path={completedPath}
            options={{
              strokeColor: "#4285F4",
              strokeOpacity: 0.2,
              strokeWeight: 8,
              zIndex: 2
            }}
          />
        )}

        {/* REMAINING PATH (Bold Blue - the active path ahead) */}
        {remainingPath.length > 0 && (
          <Polyline
            path={remainingPath}
            options={{
              strokeColor: "#1a73e8",
              strokeOpacity: 1,
              strokeWeight: 8,
              zIndex: 10
            }}
          />
        )}

        {/* 5. DIRECTIONAL USER ARROW (The "Gmap" blue icon) */}
        {userLocation && (
          <Marker
            position={userLocation}
            icon={{
              // This SVG path creates the standard Google Navigation Arrow
              path: "M12,2L4.5,20.29L5.21,21L12,18L18.79,21L19.5,20.29L12,2Z",
              fillColor: "#1a73e8",
              fillOpacity: 1,
              strokeColor: "#ffffff",
              strokeWeight: 2,
              scale: 2,
              rotation: userHeading, // Points where the user is moving
              anchor: new window.google.maps.Point(12, 12),
            }}
          />
        )}
      </GoogleMap>
    </div>
  );
}

// Styling for the floating info card
const navOverlayStyle = {
  position: 'absolute',
  top: '30px',
  left: '50%',
  transform: 'translateX(-50%)',
  backgroundColor: 'rgba(255, 255, 255, 0.95)',
  padding: '20px 30px',
  borderRadius: '20px',
  boxShadow: '0 10px 30px rgba(0,0,0,0.12)',
  zIndex: 100,
  minWidth: '320px',
  textAlign: 'center',
  fontFamily: '"Inter", "Segoe UI", sans-serif',
  backdropFilter: 'blur(10px)',
  border: '1px solid rgba(255,255,255,0.3)'
};
