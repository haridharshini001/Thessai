import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import {
  MapPin,
  Navigation,
  AlertCircle,
  Loader2,
  Plus,
  Trash2,
  Car,
  Bike,
  Bus,
  MapPinIcon,
} from 'lucide-react';

/**
 * RouteControlPanel - Left-side control panel for route entry and filters
 * Displays search inputs, vehicle selector, route list, and nearby places
 */
export function RouteControlPanel({
  origin,
  setOrigin,
  destination,
  setDestination,
  vehicleType,
  setVehicleType,
  loading,
  error,
  onSearch,
  routes,
  selectedRouteIdx,
  onSelectRoute,
  userLocation,
  onGetLocation,
  nearbyCategory,
  setNearbyCategory,
  nearbyPlaces,
  onSelectPlace,
  formatDuration,
  formatDistance,
  liveRoutes,
}) {
  const [showNearby, setShowNearby] = useState(false);

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      onSearch();
    }
  };

  return (
    <div className="md:w-96 bg-background border-r border-border flex flex-col order-2 md:order-1 h-[55vh] md:h-full overflow-y-auto">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-background border-b border-border p-4">
        <h2 className="text-xl font-bold font-outfit mb-1">Route Finder</h2>
        <p className="text-sm text-muted-foreground">Find the best routes between locations</p>
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="p-4 space-y-4">
          {/* Error Alert */}
          {error && (
            <div className="flex gap-2 p-3 rounded-lg bg-destructive/10 border border-destructive/30">
              <AlertCircle size={16} className="text-destructive flex-shrink-0 mt-0.5" />
              <p className="text-xs text-destructive">{error}</p>
            </div>
          )}

          {/* Vehicle Type Selector */}
          <div>
            <label className="text-sm font-semibold block mb-2">Vehicle Type</label>
            <div className="flex gap-2">
              {[
                { value: 'car', label: 'Car', icon: Car },
                { value: 'bike', label: 'Bike', icon: Bike },
                { value: 'bus', label: 'Bus', icon: Bus },
              ].map((v) => (
                <Button
                  key={v.value}
                  variant={vehicleType === v.value ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setVehicleType(v.value)}
                  className="flex-1"
                  disabled={loading}
                >
                  <v.icon size={16} className="mr-1" />
                  {v.label}
                </Button>
              ))}
            </div>
          </div>

          <Separator />

          {/* Origin Input */}
          <div>
            <label className="text-sm font-semibold block mb-2">From</label>
            <div className="relative">
              <MapPin size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Enter origin address"
                value={origin}
                onChange={(e) => setOrigin(e.target.value)}
                onKeyPress={handleKeyPress}
                disabled={loading}
                className="pl-9"
              />
            </div>
          </div>

          {/* Destination Input */}
          <div>
            <label className="text-sm font-semibold block mb-2">To</label>
            <div className="relative">
              <MapPinIcon size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Enter destination address"
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                onKeyPress={handleKeyPress}
                disabled={loading}
                className="pl-9"
              />
            </div>
          </div>

          {/* Search Button */}
          <Button
            onClick={onSearch}
            disabled={loading || !origin.trim() || !destination.trim()}
            className="w-full"
            size="lg"
          >
            {loading ? (
              <>
                <Loader2 size={16} className="mr-2 animate-spin" />
                Finding routes...
              </>
            ) : (
              <>
                <Navigation size={16} className="mr-2" />
                Search Routes
              </>
            )}
          </Button>

          {/* Location Button */}
          {navigator.geolocation && (
            <Button
              onClick={onGetLocation}
              variant="outline"
              className="w-full"
              disabled={loading}
            >
              <MapPin size={16} className="mr-2" />
              Use My Location
            </Button>
          )}

          {/* Current Location Display */}
          {userLocation && (
            <Card className="bg-primary/5 border-primary/20">
              <CardContent className="pt-4">
                <p className="text-xs text-muted-foreground">Your Location</p>
                <p className="text-sm font-mono font-semibold">
                  {userLocation.lat.toFixed(4)}, {userLocation.lng.toFixed(4)}
                </p>
              </CardContent>
            </Card>
          )}

          <Separator />

          {/* Routes List */}
          {routes && routes.routes && routes.routes.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold mb-2">
                Routes ({routes.routes.length})
              </h3>
              <div className="space-y-2">
                {routes.routes.map((route, idx) => (
                  <Card
                    key={idx}
                    onClick={() => onSelectRoute(idx)}
                    className={`cursor-pointer transition-all ${selectedRouteIdx === idx
                        ? 'bg-primary/10 border-primary'
                        : 'hover:bg-muted'
                      }`}
                  >
                    <CardContent className="p-3">
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <p className="font-semibold text-sm">{route.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {formatDistance(route.distance_km)}
                          </p>
                        </div>
                        {idx === 0 && (
                          <Badge className="bg-green-600 text-white">Best</Badge>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {formatDuration(route.duration_minutes)}
                      </p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}

          <Separator />

          {/* Live Recent Searches (Firestore) */}
          {liveRoutes && liveRoutes.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold mb-2 flex items-center gap-2">
                <span className="relative flex h-3 w-3">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500"></span>
                </span>
                Live Recent Searches
              </h3>
              <div className="space-y-2 max-h-48 overflow-y-auto pr-2">
                {liveRoutes.slice(0, 10).map((lr) => (
                  <Card key={lr.id} className="bg-muted/50">
                    <CardContent className="p-2.5">
                      <div className="flex justify-between items-center">
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-semibold truncate">{lr.source} → {lr.destination}</p>
                          <div className="flex gap-2 mt-1">
                            <span className="text-[10px] text-muted-foreground bg-background px-1.5 py-0.5 rounded">{lr.distance}</span>
                            <span className="text-[10px] text-muted-foreground bg-background px-1.5 py-0.5 rounded">{lr.duration}</span>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}

          <Separator />

          {/* Nearby Places Section */}
          <div>
            <Button
              variant="outline"
              onClick={() => setShowNearby(!showNearby)}
              className="w-full"
            >
              🔍 Nearby Places
            </Button>

            {showNearby && (
              <div className="mt-3 space-y-2">
                <div className="grid grid-cols-3 gap-2">
                  {['restaurant', 'hospital', 'fuel'].map((cat) => (
                    <Button
                      key={cat}
                      variant={nearbyCategory === cat ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setNearbyCategory(cat)}
                      className="capitalize text-xs"
                    >
                      {cat === 'restaurant' ? '🍽️' : cat === 'hospital' ? '⚕️' : '⛽'} {cat}
                    </Button>
                  ))}
                </div>

                {nearbyPlaces && nearbyPlaces.length > 0 && (
                  <div className="max-h-40 overflow-y-auto border rounded-lg p-2 space-y-2">
                    {nearbyPlaces.map((place) => (
                      <div
                        key={place.id}
                        onClick={() => onSelectPlace(place)}
                        className="p-2 hover:bg-muted rounded cursor-pointer text-xs"
                      >
                        <p className="font-semibold">{place.name}</p>
                        <p className="text-muted-foreground">
                          {place.lat.toFixed(4)}, {place.lng.toFixed(4)}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
