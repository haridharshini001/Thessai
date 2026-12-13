import { MapContainer, TileLayer, ZoomControl } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { GoogleMapView } from './GoogleMapView';
import { LocationMarkers } from './LocationMarkers';
import { RoutePolyline } from './RoutePolyline';
import { RadiusCircle } from './RadiusCircle';
import { useTheme } from '@/lib/ThemeProvider';
import { LEAFLET_DARK_TILES, LEAFLET_LIGHT_TILES, LEAFLET_ATTRIBUTION } from '@/lib/MapStyles';

/**
 * Enhanced Map View Component
 * Main map component that integrates all map features
 * Now supports both Leaflet (OpenStreetMap) and Google Maps engines
 */
export const EnhancedMapView = (props) => {
  const {
    engine = 'leaflet',
    center = [20.5937, 78.9629], // India center as default
    zoom = 5,
    userLocation = null,
    destination = null,
    source = null,
    nearbyPlaces = [],
    routes = [],
    radiusKm = null,
    radiusColor = '#06b6d4',
    onMarkerClick = null,
    onMapClick = null,
    className = '',
    height = '600px',
  } = props;

  const { theme } = useTheme();

  // Render Google Map if engine is 'google'
  if (engine === 'google') {
    return (
      <GoogleMapView
        {...props}
        center={Array.isArray(center) ? { lat: center[0], lng: center[1] } : center}
      />
    );
  }

  // Fallback to Leaflet (existing implementation)
  return (
    <div className={`relative ${className}`} style={{ height }}>
      <MapContainer
        center={center}
        zoom={zoom}
        style={{ width: '100%', height: '100%', borderRadius: '0.75rem' }}
        zoomControl={false}
      >
        {/* OpenStreetMap Tiles */}
        <TileLayer
          url={theme === 'dark' ? LEAFLET_DARK_TILES : LEAFLET_LIGHT_TILES}
          attribution={LEAFLET_ATTRIBUTION}
          maxZoom={19}
        />

        {/* Custom Zoom Control */}
        <ZoomControl position="bottomright" />

        {/* Radius Circle (Search Area) */}
        {radiusKm && userLocation && (
          <RadiusCircle
            center={userLocation}
            radiusKm={radiusKm}
            color={radiusColor}
          />
        )}

        {/* Routes */}
        {routes && Array.isArray(routes) &&
          routes.map((route, idx) => (
            <RoutePolyline
              key={route.id || idx}
              route={route}
              color={route.color || getRouteColor(idx)}
              label={route.label || `Route ${idx + 1}`}
              onClick={onMapClick}
            />
          ))}

        {/* Markers */}
        <LocationMarkers
          userLocation={userLocation}
          destination={destination}
          source={source}
          nearbyPlaces={nearbyPlaces}
          onMarkerClick={onMarkerClick}
        />
      </MapContainer>

      {/* Map Legend */}
      <div className={`absolute bottom-4 left-4 backdrop-blur rounded-lg shadow-lg p-3 text-xs z-[400] max-w-xs border ${theme === 'dark' ? 'bg-slate-800/90 text-slate-200 border-slate-700' : 'bg-white/90 text-gray-700 border-gray-100'}`}>
        <h4 className={`font-semibold mb-2 ${theme === 'dark' ? 'text-slate-100' : 'text-gray-700'}`}>Map Legend (OSM)</h4>
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-blue-500"></div>
            <span>Your Location</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-green-500"></div>
            <span>Source</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-red-500"></div>
            <span>Destination</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-gray-500"></div>
            <span>Nearby Places</span>
          </div>
        </div>
      </div>
    </div>
  );
};

const getRouteColor = (index) => {
  const colors = ['#3b82f6', '#ef4444', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899'];
  return colors[index % colors.length];
};

