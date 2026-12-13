import { Circle } from 'react-leaflet';

/**
 * Component to display a radius circle on the map
 * Shows search area or coverage zone
 */
export const RadiusCircle = ({ center, radiusKm = 5, color = '#06b6d4', label = null }) => {
  if (!center || !center.lat || !center.lng) {
    return null;
  }

  // Convert km to meters for Leaflet circle
  const radiusMeters = radiusKm * 1000;

  return (
    <Circle
      center={[center.lat, center.lng]}
      radius={radiusMeters}
      color={color}
      fillColor={color}
      fillOpacity={0.1}
      weight={2}
      dashArray="5, 5"
    />
  );
};
