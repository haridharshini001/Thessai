import { useState, useCallback } from 'react';
import * as turf from 'turf';

/**
 * Custom hook for searching nearby places using OSM Nominatim API
 * Uses Turf.js for distance calculations
 */
export const useNearbySearch = () => {
  const [nearbyPlaces, setNearbyPlaces] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const searchNearby = useCallback(async (lat, lng, radiusKm, category = null) => {
    setLoading(true);
    setError(null);

    try {
      // Use Nominatim API to search for places
      const query = category ? category : 'amenity';
      const url = `https://nominatim.openstreetmap.org/search?format=json&lat=${lat}&lon=${lng}&radius=${radiusKm * 1000}&amenity=${query}&limit=50`;

      const response = await fetch(url, {
        headers: { 'Accept': 'application/json' },
      });

      if (!response.ok) throw new Error('Failed to fetch nearby places');

      const data = await response.json();

      // Filter and calculate distances using Turf
      const userPoint = turf.point([lng, lat]);

      const enrichedPlaces = data
        .filter(place => place.lat && place.lon)
        .map(place => {
          const placePoint = turf.point([parseFloat(place.lon), parseFloat(place.lat)]);
          const distance = turf.distance(userPoint, placePoint, { units: 'kilometers' });

          return {
            id: place.osm_id,
            name: place.name || place.display_name?.split(',')[0] || 'Unknown Place',
            lat: parseFloat(place.lat),
            lng: parseFloat(place.lon),
            distance: distance.toFixed(2),
            category: place.type || 'place',
            address: place.display_name || '',
            osmId: place.osm_id,
          };
        })
        .filter(place => parseFloat(place.distance) <= radiusKm)
        .sort((a, b) => parseFloat(a.distance) - parseFloat(b.distance));

      setNearbyPlaces(enrichedPlaces);
      setLoading(false);
      return enrichedPlaces;
    } catch (err) {
      setError(err.message || 'Failed to search nearby places');
      setLoading(false);
      return [];
    }
  }, []);

  const searchByCategory = useCallback(async (lat, lng, radiusKm, categories = []) => {
    if (categories.length === 0) {
      setNearbyPlaces([]);
      return [];
    }

    setLoading(true);
    setError(null);

    try {
      const userPoint = turf.point([lng, lat]);
      let allPlaces = [];

      // Search for each category in parallel
      const promises = categories.map(category =>
        fetch(
          `https://nominatim.openstreetmap.org/search?format=json&q=${category}&lat=${lat}&lon=${lng}&radius=${radiusKm * 1000}&limit=30`,
          { headers: { 'Accept': 'application/json' } }
        )
          .then(res => res.json())
          .catch(() => [])
      );

      const results = await Promise.all(promises);

      // Combine and deduplicate results
      const placeMap = new Map();

      results.forEach((data, idx) => {
        data.forEach(place => {
          if (place.lat && place.lon) {
            const key = `${place.lat}_${place.lon}`;

            if (!placeMap.has(key)) {
              const placePoint = turf.point([parseFloat(place.lon), parseFloat(place.lat)]);
              const distance = turf.distance(userPoint, placePoint, { units: 'kilometers' });

              if (distance <= radiusKm) {
                placeMap.set(key, {
                  id: place.osm_id,
                  name: place.name || place.display_name?.split(',')[0] || 'Unknown Place',
                  lat: parseFloat(place.lat),
                  lng: parseFloat(place.lon),
                  distance: distance.toFixed(2),
                  category: categories[idx],
                  address: place.display_name || '',
                  osmId: place.osm_id,
                });
              }
            }
          }
        });
      });

      allPlaces = Array.from(placeMap.values()).sort(
        (a, b) => parseFloat(a.distance) - parseFloat(b.distance)
      );

      setNearbyPlaces(allPlaces);
      setLoading(false);
      return allPlaces;
    } catch (err) {
      setError(err.message || 'Failed to search nearby places');
      setLoading(false);
      return [];
    }
  }, []);

  return {
    nearbyPlaces,
    loading,
    error,
    searchNearby,
    searchByCategory,
  };
};
