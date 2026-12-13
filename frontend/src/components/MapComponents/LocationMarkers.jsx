import { Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import { MapPin, Home, Navigation, AlertCircle } from 'lucide-react';

/**
 * Component to render different types of location markers on the map
 * Supports user location, destinations, sources, and nearby places
 */

// Create custom marker icons
const createMarkerIcon = (color, type = 'default') => {
  const iconHtml = `
    <div style="
      background-color: ${color};
      width: 30px;
      height: 30px;
      border-radius: 50%;
      border: 3px solid white;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 2px 8px rgba(0,0,0,0.3);
    ">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2">
        <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
        <circle cx="12" cy="10" r="3"></circle>
      </svg>
    </div>
  `;

  return L.divIcon({
    html: iconHtml,
    className: 'custom-marker',
    iconSize: [30, 30],
    iconAnchor: [15, 30],
    popupAnchor: [0, -30],
  });
};

export const LocationMarkers = ({
  userLocation = null,
  destination = null,
  source = null,
  nearbyPlaces = [],
  onMarkerClick = null,
}) => {
  return (
    <>
      {/* User Location Marker */}
      {userLocation && (
        <Marker
          position={[userLocation.lat, userLocation.lng]}
          icon={createMarkerIcon('#3b82f6', 'user')}
          eventHandlers={{
            click: () => onMarkerClick?.('user', userLocation),
          }}
        >
          <Popup>
            <div className="min-w-max p-2">
              <h3 className="font-semibold text-sm flex items-center gap-2">
                <Navigation size={14} /> Your Location
              </h3>
              <p className="text-xs text-gray-600">
                {userLocation.lat?.toFixed(4)}, {userLocation.lng?.toFixed(4)}
              </p>
              {userLocation.accuracy && (
                <p className="text-xs text-gray-500">Accuracy: ±{userLocation.accuracy?.toFixed(0)}m</p>
              )}
            </div>
          </Popup>
        </Marker>
      )}

      {/* Source Location Marker */}
      {source && (
        <Marker
          position={[source.lat, source.lng]}
          icon={createMarkerIcon('#10b981', 'source')}
          eventHandlers={{
            click: () => onMarkerClick?.('source', source),
          }}
        >
          <Popup>
            <div className="min-w-max p-2">
              <h3 className="font-semibold text-sm flex items-center gap-2">
                <Home size={14} /> Source
              </h3>
              <p className="text-xs text-gray-600">{source.name || 'Source Location'}</p>
              {source.address && <p className="text-xs text-gray-500">{source.address}</p>}
            </div>
          </Popup>
        </Marker>
      )}

      {/* Destination Marker */}
      {destination && (
        <Marker
          position={[destination.lat, destination.lng]}
          icon={createMarkerIcon('#ef4444', 'destination')}
          eventHandlers={{
            click: () => onMarkerClick?.('destination', destination),
          }}
        >
          <Popup>
            <div className="min-w-max p-2">
              <h3 className="font-semibold text-sm flex items-center gap-2">
                <MapPin size={14} /> Destination
              </h3>
              <p className="text-xs text-gray-600">{destination.name || 'Destination'}</p>
              {destination.address && <p className="text-xs text-gray-500">{destination.address}</p>}
            </div>
          </Popup>
        </Marker>
      )}

      {/* Nearby Places Markers */}
      {nearbyPlaces && Array.isArray(nearbyPlaces) &&
        nearbyPlaces.map(place => (
          <Marker
            key={place.id || place.osmId}
            position={[place.lat, place.lng]}
            icon={createMarkerIcon(getCategoryColor(place.category), 'place')}
            eventHandlers={{
              click: () => onMarkerClick?.('place', place),
            }}
          >
            <Popup>
              <div className="min-w-max p-2 max-w-xs">
                <h3 className="font-semibold text-sm">{place.name}</h3>
                <p className="text-xs text-gray-600 capitalize">{place.category}</p>
                {place.distance && (
                  <p className="text-xs text-gray-500">
                    Distance: {place.distance} km
                  </p>
                )}
                {place.address && (
                  <p className="text-xs text-gray-500 truncate">{place.address}</p>
                )}
              </div>
            </Popup>
          </Marker>
        ))}
    </>
  );
};

// Helper function to assign colors based on category
const getCategoryColor = (category) => {
  const categoryColors = {
    hospital: '#ef4444',
    restaurant: '#f97316',
    cafe: '#eab308',
    hotel: '#8b5cf6',
    shop: '#ec4899',
    pharmacy: '#06b6d4',
    bank: '#6366f1',
    school: '#10b981',
    park: '#22c55e',
    default: '#6b7280',
  };

  // Exact match
  if (categoryColors[category?.toLowerCase()]) {
    return categoryColors[category.toLowerCase()];
  }

  // Substring match
  const key = Object.keys(categoryColors).find(k => category?.toLowerCase().includes(k));
  return categoryColors[key] || categoryColors.default;
};
