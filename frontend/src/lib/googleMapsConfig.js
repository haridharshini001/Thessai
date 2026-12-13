/**
 * Single source of truth for Google Maps JS API loader config.
 * ALL components must import from here — never define their own config.
 *
 * Google Maps JS is loaded directly in index.html (before React starts),
 * so useJsApiLoader here just watches for window.google to become available.
 * Using @react-google-maps/api v2.20.8
 */

export const GOOGLE_MAPS_LIBRARIES = ['places', 'geometry', 'directions'];

export const GOOGLE_MAPS_LOADER_OPTIONS = {
  id: 'google-map-script',
  googleMapsApiKey: process.env.REACT_APP_GOOGLE_MAPS_API_KEY || 'AIzaSyD9vpFF9dPNFg3_KrIzYhIr-r4IiIUwNTQ',
  libraries: GOOGLE_MAPS_LIBRARIES,
};
