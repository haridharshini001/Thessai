import { useState, useCallback } from 'react';
import { carbonCalculator } from '@/lib/api';

// Carbon emissions factor (kg CO2/km) for different vehicle types
const EMISSION_FACTORS = {
  car: 0.21,
  bike: 0.02,
  'e-bike': 0.01,
  bus: 0.10,
  'electric-car': 0.10,
  walk: 0.0,
  scooter: 0.03,
};

// Vehicle capacity (persons) for shared transportation
const VEHICLE_CAPACITY = {
  car: 5,
  bus: 50,
  'electric-car': 5,
  bike: 1,
  'e-bike': 1,
  walk: 1,
  scooter: 1,
};

/**
 * Custom hook for carbon emission calculations
 * Calculates emissions for different vehicle types and routes
 */
export const useCarbonCalculation = () => {
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const calculateCarbonOfflineInner = useCallback((vehicleType, distanceKm, passengers = 1) => {
    try {
      const factor = EMISSION_FACTORS[vehicleType] || 0.21;
      const capacity = VEHICLE_CAPACITY[vehicleType] || 1;
      const passengerCount = Math.max(passengers, 1);

      const totalEmissions = distanceKm * factor;
      const perPersonEmissions = totalEmissions / Math.max(passengerCount, 1);

      return {
        vehicle_type: vehicleType,
        distance_km: distanceKm,
        passengers: passengerCount,
        total_emissions_kg: parseFloat(totalEmissions.toFixed(3)),
        per_person_emissions_kg: parseFloat(perPersonEmissions.toFixed(3)),
        emissions_saved_vs_car: vehicleType !== 'car'
          ? parseFloat(((distanceKm * EMISSION_FACTORS.car) - totalEmissions).toFixed(3))
          : 0,
      };
    } catch (err) {
      console.error('Carbon offline calculation error:', err);
      return null;
    }
  }, [EMISSION_FACTORS, VEHICLE_CAPACITY]); // eslint-disable-line react-hooks/exhaustive-deps

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const calculateCarbon = useCallback(async (vehicleType, distanceKm, passengers = 1) => {
    setLoading(true);
    setError(null);

    try {
      const response = await carbonCalculator(vehicleType, distanceKm, passengers);
      const data = response.data;

      // Enrich with additional calculations
      const enrichedResult = {
        ...data,
        calculatedAt: new Date().toISOString(),
      };

      setResult(enrichedResult);
      setLoading(false);
      return enrichedResult;
    } catch (err) {
      const errorMsg = err.response?.data?.detail || err.message || 'Failed to calculate carbon';
      setError(errorMsg);
      setLoading(false);

      // Fallback calculation if API fails
      return calculateCarbonOfflineInner(vehicleType, distanceKm, passengers);
    }
  }, [calculateCarbonOfflineInner]);

  // Use the inner function as the exported one for backwards compatibility
  const calculateCarbonOffline = calculateCarbonOfflineInner;

  const compareEmissions = useCallback((distanceKm, passengers = 1) => {
    const comparison = {};

    Object.keys(EMISSION_FACTORS).forEach(vehicleType => {
      const factor = EMISSION_FACTORS[vehicleType];
      const totalEmissions = distanceKm * factor;
      const perPersonEmissions = totalEmissions / Math.max(passengers, 1);

      comparison[vehicleType] = {
        total_emissions: parseFloat(totalEmissions.toFixed(3)),
        per_person: parseFloat(perPersonEmissions.toFixed(3)),
      };
    });

    return comparison;
  }, [EMISSION_FACTORS]); // eslint-disable-line react-hooks/exhaustive-deps

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const getRecommendation = useCallback((distanceKm) => {
    const recommendations = [];

    if (distanceKm < 2) {
      recommendations.push({
        type: 'walk',
        reason: 'Perfect for walking - less than 2 km',
        emissions: 0,
        emoji: '🚶',
      });
    }

    if (distanceKm < 5) {
      recommendations.push({
        type: 'bike',
        reason: 'Great for biking - less than 5 km',
        emissions: (distanceKm * EMISSION_FACTORS.bike).toFixed(3),
        emoji: '🚴',
      });
    }

    recommendations.push({
      type: 'e-bike',
      reason: 'Lowest emissions for short-medium distances',
      emissions: (distanceKm * EMISSION_FACTORS['e-bike']).toFixed(3),
      emoji: '🔋',
    });

    recommendations.push({
      type: 'electric-car',
      reason: 'Zero-emission option for longer distances',
      emissions: (distanceKm * EMISSION_FACTORS['electric-car']).toFixed(3),
      emoji: '⚡',
    });

    recommendations.push({
      type: 'bus',
      reason: 'Most eco-friendly for groups',
      emissions: (distanceKm * EMISSION_FACTORS.bus).toFixed(3),
      emoji: '🚌',
    });

    return recommendations.sort(
      (a, b) => parseFloat(a.emissions) - parseFloat(b.emissions)
    );
  }, []);

  return {
    result,
    loading,
    error,
    calculateCarbon,
    calculateCarbonOffline,
    compareEmissions,
    getRecommendation,
    EMISSION_FACTORS: EMISSION_FACTORS,
    VEHICLE_CAPACITY: VEHICLE_CAPACITY,
  };
};
