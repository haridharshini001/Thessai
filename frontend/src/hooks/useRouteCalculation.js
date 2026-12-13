import { useState, useCallback } from 'react';
import * as turf from 'turf';
import { routeCompare, multiDestCompare } from '@/lib/api';

/**
 * Custom hook for calculating multiple routes
 * Uses backend API and Turf.js for route calculations
 */
export const useRouteCalculation = () => {
  const [routes, setRoutes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const calculateSingleRoute = useCallback(async (origin, destination, vehicleType = 'car') => {
    setLoading(true);
    setError(null);

    try {
      const response = await routeCompare(origin, destination, vehicleType);
      const routeData = response.data;

      setRoutes([routeData]);
      setLoading(false);
      return routeData;
    } catch (err) {
      const errorMsg = err.response?.data?.detail || err.message || 'Failed to calculate route';
      setError(errorMsg);
      setLoading(false);
      return null;
    }
  }, []);

  const calculateMultipleRoutes = useCallback(
    async (origin, destinations, vehicleType = 'car') => {
      setLoading(true);
      setError(null);

      try {
        const response = await multiDestCompare(origin, destinations, vehicleType);
        const routesData = response.data.routes || [];

        // Enrich with route ordering
        const enrichedRoutes = routesData.map((route, idx) => ({
          ...route,
          order: idx,
          color: getRouteColor(idx),
        }));

        setRoutes(enrichedRoutes);
        setLoading(false);
        return enrichedRoutes;
      } catch (err) {
        const errorMsg = err.response?.data?.detail || err.message || 'Failed to calculate routes';
        setError(errorMsg);
        setLoading(false);
        return [];
      }
    },
    []
  );

  // Calculate distance between two coordinates using Turf
  const calculateDistance = useCallback((lat1, lng1, lat2, lng2) => {
    try {
      const point1 = turf.point([lng1, lat1]);
      const point2 = turf.point([lng2, lat2]);
      const distance = turf.distance(point1, point2, { units: 'kilometers' });
      return distance.toFixed(2);
    } catch (err) {
      console.error('Distance calculation error:', err);
      return 0;
    }
  }, []);

  // Calculate bearing between two coordinates
  const calculateBearing = useCallback((lat1, lng1, lat2, lng2) => {
    try {
      const point1 = turf.point([lng1, lat1]);
      const point2 = turf.point([lng2, lat2]);
      const bearing = turf.bearing(point1, point2);
      return bearing.toFixed(2);
    } catch (err) {
      console.error('Bearing calculation error:', err);
      return 0;
    }
  }, []);

  // Generate a circle/radius around a point
  const generateRadiusCircle = useCallback((lat, lng, radiusKm) => {
    try {
      const center = turf.point([lng, lat]);
      const circle = turf.circle(center, radiusKm, { steps: 64, units: 'kilometers' });
      return circle;
    } catch (err) {
      console.error('Circle generation error:', err);
      return null;
    }
  }, []);

  return {
    routes,
    loading,
    error,
    calculateSingleRoute,
    calculateMultipleRoutes,
    calculateDistance,
    calculateBearing,
    generateRadiusCircle,
  };
};

// Helper function to assign colors to routes
const getRouteColor = (index) => {
  const colors = [
    '#3b82f6', // Blue
    '#ef4444', // Red
    '#10b981', // Green
    '#f59e0b', // Amber
    '#8b5cf6', // Violet
    '#ec4899', // Pink
  ];
  return colors[index % colors.length];
};
