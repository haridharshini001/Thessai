import { useState, useEffect, useRef, useCallback } from 'react';

/**
 * Custom hook for browser geolocation API
 * Handles location tracking with error handling and cleanup
 */
export const useGeolocation = () => {
  const [location, setLocation] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [accuracy, setAccuracy] = useState(null);
  const watchIdRef = useRef(null);
  const prevCoordsRef = useRef(null);

  // Calculate heading between two points (in degrees)
  const calculateHeading = useCallback((lat1, lon1, lat2, lon2) => {
    const toRad = (deg) => (deg * Math.PI) / 180;
    const toDeg = (rad) => (rad * 180) / Math.PI;

    const dLon = toRad(lon2 - lon1);
    const y = Math.sin(dLon) * Math.cos(toRad(lat2));
    const x =
      Math.cos(toRad(lat1)) * Math.sin(toRad(lat2)) -
      Math.sin(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.cos(dLon);

    let brng = toDeg(Math.atan2(y, x));
    return (brng + 360) % 360;
  }, []);

  const startTracking = useCallback(() => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by this browser');
      return;
    }

    if (watchIdRef.current !== null) {
      // Already tracking
      return;
    }

    setLoading(true);
    setError(null);

    const options = {
      enableHighAccuracy: true,
      timeout: 15000,
      maximumAge: 0,
    };

    watchIdRef.current = navigator.geolocation.watchPosition(
      (position) => {
        const { latitude, longitude, accuracy: posAccuracy, speed } = position.coords;
        let { heading } = position.coords;

        // Calculate heading if not provided by device but we have previous coords
        if ((heading === null || heading === undefined || isNaN(heading)) && prevCoordsRef.current) {
          const dist = Math.sqrt(
            Math.pow(latitude - prevCoordsRef.current.lat, 2) +
            Math.pow(longitude - prevCoordsRef.current.lng, 2)
          );
          // Only calculate new heading if moved significantly (approx > 1 meter)
          if (dist > 0.00001) {
            heading = calculateHeading(
              prevCoordsRef.current.lat, prevCoordsRef.current.lng,
              latitude, longitude
            );
          } else {
            heading = prevCoordsRef.current.heading || 0;
          }
        }

        console.log(`📍 Live Location: ${latitude.toFixed(6)}, ${longitude.toFixed(6)} (Accuracy: ${Math.round(posAccuracy)}m)`);

        const newLocation = { lat: latitude, lng: longitude, heading: heading || 0, speed: speed || 0 };
        setLocation(newLocation);
        setAccuracy(posAccuracy);
        setLoading(false);
        setError(null);

        prevCoordsRef.current = { lat: latitude, lng: longitude, heading: heading || 0 };
      },
      (err) => {
        let errorMessage = 'Failed to get location';
        switch (err.code) {
          case 1:
            errorMessage = 'Location permission denied. Please allow location access.';
            break;
          case 2:
            errorMessage = 'Location unavailable. Check your GPS/network.';
            break;
          case 3:
            errorMessage = 'Location request timed out. Retrying...';
            break;
          default:
            errorMessage = err.message;
        }
        setError(errorMessage);
        setLoading(false);
      },
      options
    );
  }, [calculateHeading]);

  /**
   * Get location once without continuous watching
   */
  const getLocationOnce = useCallback(() => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by this browser');
      return;
    }

    setLoading(true);
    setError(null);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude, accuracy: posAccuracy, speed } = position.coords;
        const newLocation = { lat: latitude, lng: longitude, heading: 0, speed: speed || 0 };
        setLocation(newLocation);
        setAccuracy(posAccuracy);
        setLoading(false);
        setError(null);
        prevCoordsRef.current = { lat: latitude, lng: longitude, heading: 0 };
      },
      (err) => {
        let errorMessage = 'Failed to get location';
        switch (err.code) {
          case 1: errorMessage = 'Location permission denied.'; break;
          case 2: errorMessage = 'Location unavailable.'; break;
          case 3: errorMessage = 'Location request timed out.'; break;
          default: errorMessage = err.message;
        }
        setError(errorMessage);
        setLoading(false);
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 30000 }
    );
  }, []);

  const stopTracking = useCallback(() => {
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopTracking();
    };
  }, [stopTracking]);

  return {
    location,
    error,
    loading,
    accuracy,
    startTracking,
    stopTracking,
    getLocationOnce,
  };
};
