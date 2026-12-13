import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Slider } from '@/components/ui/slider';
import { Navigation, MapPin, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useGeolocation } from '@/hooks/useGeolocation';

/**
 * Live Location Tracker Component
 * Enables browser geolocation and displays current location with radius
 */
export const LiveLocationTracker = ({
  onLocationChange = null,
  onRadiusChange = null,
  initialRadius = 5,
  maxRadius = 50,
}) => {
  const { location, error, loading, accuracy, startTracking, stopTracking, getLocationOnce } =
    useGeolocation();
  const [isTracking, setIsTracking] = useState(false);
  const [radius, setRadius] = useState(initialRadius);

  const handleStartTracking = () => {
    startTracking();
    setIsTracking(true);
  };

  const handleStopTracking = () => {
    stopTracking();
    setIsTracking(false);
  };

  const handleGetLocation = () => {
    getLocationOnce();
  };

  // Notify parent about location updates
  useEffect(() => {
    if (location && onLocationChange) {
      onLocationChange({ ...location, accuracy });
    }
  }, [location, accuracy, onLocationChange]);

  // Notify parent about radius updates
  useEffect(() => {
    if (onRadiusChange) {
      onRadiusChange(radius);
    }
  }, [radius, onRadiusChange]);

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <Navigation size={20} />
          Live Location Tracker
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Location Status */}
        <div className="space-y-2">
          <label className="text-sm font-medium">Location Status</label>
          <div className="flex items-center gap-2 p-3 rounded-lg bg-gray-50">
            {loading && <div className="animate-spin text-primary">⟳</div>}
            {!loading && location && <CheckCircle2 size={18} className="text-green-500" />}
            {!loading && !location && <AlertCircle size={18} className="text-yellow-500" />}
            <span className="text-sm">
              {loading && 'Getting location...'}
              {!loading && location && `Location acquired`}
              {!loading && !location && 'Location not set'}
            </span>
          </div>
        </div>

        {/* Location Display */}
        {location && (
          <div className="space-y-2">
            <label className="text-sm font-medium">Coordinates</label>
            <div className="grid grid-cols-2 gap-2">
              <Input
                type="text"
                value={location.lat.toFixed(6)}
                readOnly
                placeholder="Latitude"
                className="text-xs"
              />
              <Input
                type="text"
                value={location.lng.toFixed(6)}
                readOnly
                placeholder="Longitude"
                className="text-xs"
              />
            </div>
            {accuracy && (
              <p className="text-xs text-gray-600">
                Accuracy: ±{accuracy.toFixed(0)} meters (±{(accuracy / 1000).toFixed(2)} km)
              </p>
            )}
          </div>
        )}

        {/* Error Display */}
        {error && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200">
            <p className="text-xs text-red-700 flex items-center gap-2">
              <AlertCircle size={14} />
              {error}
            </p>
          </div>
        )}

        {/* Tracking Controls */}
        <div className="space-y-2">
          <label className="text-sm font-medium">Tracking Controls</label>
          <div className="flex gap-2">
            <Button
              onClick={handleGetLocation}
              disabled={loading}
              variant="outline"
              className="flex-1 text-xs"
              size="sm"
            >
              <MapPin size={14} className="mr-1" />
              Get Location
            </Button>
            <Button
              onClick={isTracking ? handleStopTracking : handleStartTracking}
              variant={isTracking ? 'destructive' : 'default'}
              className="flex-1 text-xs"
              size="sm"
            >
              <Navigation size={14} className="mr-1" />
              {isTracking ? 'Stop Tracking' : 'Start Tracking'}
            </Button>
          </div>
        </div>

        {/* Radius Selector */}
        <div className="space-y-2">
          <label className="text-sm font-medium">
            Search Radius: <span className="text-primary font-semibold">{radius} km</span>
          </label>
          <Slider
            value={[radius]}
            onValueChange={(value) => setRadius(value[0])}
            min={1}
            max={maxRadius}
            step={0.5}
            className="w-full"
          />
          <div className="flex justify-between text-xs text-gray-600">
            <span>1 km</span>
            <span>{maxRadius} km</span>
          </div>
        </div>

        {/* Info Text */}
        <p className="text-xs text-gray-600 italic bg-blue-50 p-2 rounded">
          💡 Enable location to see nearby places, routes, and your position on the map in real-time.
        </p>
      </CardContent>
    </Card>
  );
};
