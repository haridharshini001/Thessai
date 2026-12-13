import { Polyline, Popup } from 'react-leaflet';

/**
 * Component to display route polylines on the map
 * Shows routes with different colors and labels
 */
export const RoutePolyline = ({ route, color = '#3b82f6', label = null, onClick = null }) => {
  if (!route || !route.coordinates || route.coordinates.length === 0) {
    return null;
  }

  // Convert coordinates to [lat, lng] format for Leaflet
  let positions = route.coordinates || [];
  if (!Array.isArray(positions)) positions = [];
  positions = positions
    .map(coord => [coord[0], coord[1]])
    .filter(c => Array.isArray(c) && c.length === 2 && c[0] != null && c[1] != null && !isNaN(c[0]) && !isNaN(c[1]))
    .map(c => [parseFloat(c[0]), parseFloat(c[1])]);

  console.log("Incoming route data (RoutePolyline):", positions);

  return Array.isArray(positions) && positions.length > 0 ? (
    <Polyline
      positions={positions}
      color={color}
      weight={3}
      opacity={0.8}
      dashArray={route.isDashed ? '10, 5' : 'none'}
      eventHandlers={{
        click: () => {
          if (onClick) onClick(route);
        },
      }}
    >
      {label && (
        <Popup>
          <div className="min-w-max p-2">
            <h3 className="font-semibold text-sm">{label}</h3>
            {route.distance && <p className="text-xs">Distance: {route.distance} km</p>}
            {route.duration && <p className="text-xs">Duration: {route.duration}</p>}
          </div>
        </Popup>
      )}
    </Polyline>
  ) : null;
};
