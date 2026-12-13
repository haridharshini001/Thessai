import { useState, useCallback } from 'react';

/**
 * Custom hook for searching nearby places using Google Places API (client-side)
 */
export const useGooglePlaces = () => {
  const [nearbyPlaces, setNearbyPlaces] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const searchByCategory = useCallback(async (lat, lng, radiusKm, categories = []) => {
    if (!window.google || !window.google.maps || !window.google.maps.places) {
      setError('Google Maps API not loaded');
      return [];
    }

    if (categories.length === 0) {
      setNearbyPlaces([]);
      return [];
    }

    setLoading(true);
    setError(null);

    try {
      const center = new window.google.maps.LatLng(lat, lng);
      // We'll create a dummy div for the PlacesService as it requires a DOM element or Map object
      const service = new window.google.maps.places.PlacesService(document.createElement('div'));

      const allPlaces = [];
      
      // Google Places API nearbySearch only takes one type at a time
      // or we can search with a keyword
      const promises = categories.map(category => {
        return new Promise((resolve) => {
          const request = {
            location: center,
            radius: radiusKm * 1000,
            type: category, // Google uses specific types like 'restaurant', 'hospital'
          };

          service.nearbySearch(request, (results, status) => {
            if (status === window.google.maps.places.PlacesServiceStatus.OK && results) {
              resolve(results.map(place => ({
                id: place.place_id,
                name: place.name,
                lat: place.geometry.location.lat(),
                lng: place.geometry.location.lng(),
                distance: (window.google.maps.geometry.spherical.computeDistanceBetween(
                  center,
                  place.geometry.location
                ) / 1000).toFixed(2),
                category: category,
                address: place.vicinity,
                rating: place.rating,
                user_ratings_total: place.user_ratings_total,
                photo: place.photos ? place.photos[0].getUrl() : null,
              })));
            } else {
              resolve([]);
            }
          });
        });
      });

      const results = await Promise.all(promises);
      
      // Flatten and deduplicate
      const flattened = results.flat();
      const placeMap = new Map();
      flattened.forEach(place => {
        placeMap.set(place.id, place);
      });

      const uniquePlaces = Array.from(placeMap.values()).sort(
        (a, b) => parseFloat(a.distance) - parseFloat(b.distance)
      );

      setNearbyPlaces(uniquePlaces);
      setLoading(false);
      return uniquePlaces;
    } catch (err) {
      console.error('Google Places Search Error:', err);
      setError('Failed to search nearby places with Google');
      setLoading(false);
      return [];
    }
  }, []);

  return {
    nearbyPlaces,
    loading,
    error,
    searchByCategory,
  };
};
