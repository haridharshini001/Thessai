import { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { EnhancedMapView } from '@/components/MapComponents/EnhancedMapView';
import { GoogleMapView } from '@/components/MapComponents/GoogleMapView';
import { LiveLocationTracker } from '@/components/Features/LiveLocationTracker';
import { NearbyPlacesSearch } from '@/components/Features/NearbyPlacesSearch';
import { RouteCreator } from '@/components/Features/RouteCreator';
import CarbonEmissionComparison from '@/components/Features/CarbonEmissionComparison';
import {
  Map as MapIcon,
  Navigation,
  MapPin,
  Leaf,
  Zap,
  Layers,
} from 'lucide-react';

/**
 * MapExplorer - Comprehensive page showcasing all map and location features
 */
export default function MapExplorer() {
  const [userLocation, setUserLocation] = useState(null);
  const [radius, setRadius] = useState(5);
  const [nearbyPlaces, setNearbyPlaces] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [selectedRoute, setSelectedRoute] = useState(null);
  const [mapCenter, setMapCenter] = useState([20.5937, 78.9629]);
  const [mapZoom, setMapZoom] = useState(5);
  const [useGoogleMap, setUseGoogleMap] = useState(true);

  const handleLocationUpdate = (location) => {
    setUserLocation(location);
    setMapCenter([location.lat, location.lng]);
    setMapZoom(12);
  };

  const handleRoutesCalculated = (calculatedRoutes) => {
    setRoutes(calculatedRoutes);
  };

  const handleRouteSelected = (route) => {
    setSelectedRoute(route);
  };

  return (
    <div className="pt-16 min-h-screen premium-bg text-[#0F172A]">
      <div className="max-w-7xl mx-auto px-4 md:px-6 py-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 bg-[#D4AF37]/10 rounded-lg">
                <MapIcon size={28} className="text-[#D4AF37]" />
              </div>
              <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-[#0F172A]">Map Explorer</h1>
            </div>
            <p className="text-[#64748B] text-base max-w-2xl">
              Next-generation geospatial discovery system. Real-time tracking, intelligent routing, and environmental impact analysis.
            </p>
          </div>

          <div className="flex items-center gap-3 bg-white p-2 rounded-xl border border-[#E2E8F0] shadow-sm">
            <div className={`p-1.5 rounded-md ${!useGoogleMap ? 'bg-[#F1F5F9] shadow-sm' : ''}`}>
              <Layers size={16} className={!useGoogleMap ? 'text-[#D4AF37]' : 'text-[#64748B]'} />
            </div>
            <div className="flex items-center space-x-2">
              <Label htmlFor="map-mode" className="text-xs font-bold uppercase tracking-wider cursor-pointer text-[#0F172A]">
                {useGoogleMap ? 'Google Maps' : 'OpenStreetMap'}
              </Label>
              <Switch 
                id="map-mode" 
                checked={useGoogleMap} 
                onCheckedChange={setUseGoogleMap}
                className="data-[state=checked]:bg-[#D4AF37]"
              />
            </div>
          </div>
        </div>

        {/* Main Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Map Section */}
          <div className="lg:col-span-2">
            <Card className="overflow-hidden border-none glass-card h-[650px] rounded-[24px]">
              {useGoogleMap ? (
                <GoogleMapView
                  center={mapCenter}
                  zoom={mapZoom}
                  userLocation={userLocation}
                  nearbyPlaces={nearbyPlaces}
                  routes={routes}
                  radiusKm={radius}
                  radiusColor="#3b82f6"
                  height="100%"
                />
              ) : (
                <EnhancedMapView
                  center={mapCenter}
                  zoom={mapZoom}
                  userLocation={userLocation}
                  nearbyPlaces={nearbyPlaces}
                  routes={routes}
                  radiusKm={radius}
                  radiusColor="#06b6d4"
                  height="100%"
                />
              )}
            </Card>
          </div>

          {/* Sidebar */}
          <div className="lg:col-span-1">
            <Tabs defaultValue="location" className="w-full space-y-6">
              <TabsList className="w-full grid grid-cols-4 mb-4 bg-[#F1F5F9] p-1.5 rounded-[12px]">
                <TabsTrigger value="location" title="Location" className="text-xs data-[state=active]:bg-[#D4AF37] data-[state=active]:text-white">
                  <Navigation size={16} />
                </TabsTrigger>
                <TabsTrigger value="nearby" title="Nearby" className="text-xs data-[state=active]:bg-[#D4AF37] data-[state=active]:text-white">
                  <MapPin size={16} />
                </TabsTrigger>
                <TabsTrigger value="routes" title="Routes" className="text-xs data-[state=active]:bg-[#D4AF37] data-[state=active]:text-white">
                  <Zap size={16} />
                </TabsTrigger>
                <TabsTrigger value="carbon" title="Carbon" className="text-xs data-[state=active]:bg-[#D4AF37] data-[state=active]:text-white">
                  <Leaf size={16} />
                </TabsTrigger>
              </TabsList>

              {/* Location Tab */}
              <TabsContent value="location" className="space-y-4">
                <LiveLocationTracker
                  onLocationChange={handleLocationUpdate}
                  onRadiusChange={setRadius}
                  initialRadius={radius}
                  maxRadius={50}
                />
              </TabsContent>

              {/* Nearby Places Tab */}
              <TabsContent value="nearby" className="space-y-4">
                <NearbyPlacesSearch
                  location={userLocation}
                  radius={radius}
                  useGoogle={useGoogleMap}
                  onPlaceSelect={(place) => {
                    setNearbyPlaces(prev => {
                      const exists = prev.find(p => p.id === place.id);
                      if (exists) return prev;
                      return [...prev, place];
                    });
                  }}
                  maxHeight="300px"
                />
              </TabsContent>

              {/* Routes Tab */}
              <TabsContent value="routes" className="space-y-4">
                <RouteCreator
                  onRoutesCalculated={handleRoutesCalculated}
                  onRouteSelected={handleRouteSelected}
                  initialSource={userLocation ? `${userLocation.lat.toFixed(2)}, ${userLocation.lng.toFixed(2)}` : null}
                />
              </TabsContent>

              {/* Carbon Tab */}
              <TabsContent value="carbon" className="space-y-4">
                <CarbonEmissionComparison
                  distance={selectedRoute?.distance || 100}
                  passengers={1}
                />
              </TabsContent>
            </Tabs>
          </div>
        </div>

        {/* Info Section */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mt-12">
          <Card className="glass-card hover:shadow-xl transition-all duration-300">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-bold flex items-center gap-2 text-[#0F172A]">
                <Navigation size={18} className="text-[#D4AF37]" />
                Live Location
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Enable browser location to track your position in real-time on the map
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <MapPin size={18} className="text-red-500" />
                Nearby Places
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Discover restaurants, hospitals, and other facilities near your location
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Zap size={18} className="text-yellow-500" />
                Route Comparison
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Plan multiple routes and compare distances, times, and costs visually
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Leaf size={18} className="text-green-500" />
                Carbon Tracker
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Calculate and compare carbon emissions across different transportation modes
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Usage Tips */}
        <Card className="mt-12 glass-card rounded-[24px] overflow-hidden">
          <div className="h-2 bg-gradient-to-r from-[#D4AF37] to-[#B8962E] w-full"></div>
          <CardHeader>
            <CardTitle className="text-lg font-bold text-[#0F172A]">Getting Started</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-[#64748B]">
            <p>
              <strong className="text-[#0F172A]">1. Enable Location:</strong> Click "Get Location" or "Start Tracking" in the Location tab to share your coordinates
            </p>
            <p>
              <strong className="text-[#0F172A]">2. Search Nearby Places:</strong> Switch to Nearby tab, select categories you're interested in, and view results on the map
            </p>
            <p>
              <strong className="text-[#0F172A]">3. Plan Routes:</strong> Go to Routes tab, enter source and destinations, then compare multiple options
            </p>
            <p>
              <strong className="text-[#0F172A]">4. Track Carbon:</strong> Select a route and see carbon emissions for different vehicle types with recommendations
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
