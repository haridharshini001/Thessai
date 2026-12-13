import axios from "axios";

/**
 * API CONFIG
 * ----------------------------------------
 * Safe backend URL handling:
 * 1. Uses .env REACT_APP_BACKEND_URL if available
 * 2. Falls back to localhost for development
 */

export const BACKEND_URL =
  process.env.REACT_APP_BACKEND_URL ||
  "http://localhost:8000";

/**
 * AXIOS INSTANCE
 */
const api = axios.create({
  baseURL: `${BACKEND_URL}/api`,
  timeout: 30000, // 30 sec timeout for route analysis / map APIs
  headers: {
    "Content-Type": "application/json",
  },
});

/**
 * GLOBAL RESPONSE / ERROR HANDLING
 */
api.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error("API Error:", error?.response || error?.message || error);

    return Promise.reject({
      success: false,
      message:
        error?.response?.data?.message ||
        error?.response?.data?.detail ||
        error?.message ||
        "Something went wrong while connecting to the server.",
      status: error?.response?.status || 500,
      raw: error,
    });
  }
);

/* =========================================================
   ROUTE + NAVIGATION APIs
========================================================= */

/**
 * Compare route between origin and destination
 */
export const routeCompare = (origin, destination, vehicleType = "car", userEmail = null) =>
  api.post("/route-compare", {
    origin,
    destination,
    vehicle_type: vehicleType,
    user_email: userEmail,
  });

/**
 * Compare multiple destinations
 */
export const multiDestCompare = (
  origin,
  destinations,
  vehicleType = "car"
) =>
  api.post("/multi-destination-compare", {
    origin,
    destinations,
    vehicle_type: vehicleType,
  });

/**
 * Alias used inside RoutePage.jsx
 */
export const multiRouteCompare = (
  origin,
  destinations,
  vehicleType = "car"
) =>
  multiDestCompare(origin, destinations, vehicleType);

/**
 * Analyze selected route
 * Used for:
 * - traffic
 * - tolls
 * - recommendations
 * - road condition
 * - peak hours
 */
export const analyzeRoute = (
  origin,
  destination,
  distanceKm,
  durationMin,
  vehicleType = "car",
  userEmail = null
) =>
  api.post("/analyze-route", {
    origin,
    destination,
    distance_km: Number(distanceKm),
    duration_min: Number(durationMin),
    vehicle_type: vehicleType,
    user_email: userEmail
  });

/* =========================================================
   NEARBY + JOURNEY APIs
========================================================= */

/**
 * Nearby hospitals / fuel / restaurants / hotels / tourism
 */
export const journeyAssistant = (
  lat,
  lng,
  radiusKm = 10,
  categories = []
) =>
  api.post("/journey-assistant", {
    lat,
    lng,
    radius_km: radiusKm,
    categories,
  });

/**
 * Wrapper helper for nearby places
 */
export const getNearbyPlaces = (
  lat,
  lng,
  radius = 10,
  category = null
) =>
  journeyAssistant(
    lat,
    lng,
    radius,
    category ? [category] : []
  );

/* =========================================================
   WEATHER + CARBON APIs
========================================================= */

/**
 * Weather intelligence
 */
export const weatherIntelligence = (
  lat,
  lng,
  locationName
) =>
  api.post("/weather-intelligence", {
    lat,
    lng,
    location_name: locationName,
  });

/**
 * Carbon emission calculator
 */
export const carbonCalculator = (
  vehicleType,
  distanceKm,
  passengers = 1,
  userEmail = null,
  mileage = null
) =>
  api.post("/carbon-calculator", {
    vehicle_type: vehicleType,
    distance_km: Number(distanceKm),
    passengers: Number(passengers),
    user_email: userEmail,
    mileage: mileage ? Number(mileage) : null,
  });

/**
 * Helper wrapper for carbon
 */
export const calculateCarbonForDistance = (
  vehicleType,
  distanceKm,
  passengers = 1,
  userEmail = null,
  mileage = null
) =>
  carbonCalculator(
    vehicleType,
    distanceKm,
    passengers,
    userEmail,
    mileage
  );

/* =========================================================
   DESTINATION SUGGESTIONS APIs
========================================================= */

/**
 * Smart destination suggestions based on:
 * - budget
 * - mode
 * - origin
 * - budget type
 */
export const destinationSuggestions = (
  budget,
  origin,
  mode = "car",
  budgetType = "balanced",
  currency = "INR"
) =>
  api.post("/destination-suggestions", {
    budget,
    origin,
    mode,
    budget_type: budgetType,
    currency,
  });

/* =========================================================
   CHAT / AI ASSISTANT APIs
========================================================= */

/**
 * Send chat message
 */
export const sendChat = (
  sessionId,
  message,
  userEmail = null,
  userName = null
) =>
  api.post("/chat", {
    session_id: sessionId,
    message,
    user_email: userEmail,
    user_name: userName,
  });

/**
 * Get chat history
 */
export const getChatHistory = (sessionId) =>
  api.get(`/chat/${sessionId}`);

/* =========================================================
   EXPORT AXIOS INSTANCE
========================================================= */

export default api;