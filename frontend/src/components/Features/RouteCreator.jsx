import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { X, Plus, Navigation, MapPin, Loader, AlertCircle, ArrowRight } from 'lucide-react';
import { useRouteCalculation } from '@/hooks/useRouteCalculation';

/**
 * Route Creator Component
 * Allows users to create routes from source to one or multiple destinations
 */
export const RouteCreator = ({
  onRoutesCalculated = null,
  onRouteSelected = null,
  initialSource = null,
}) => {
  const { routes, loading, error, calculateSingleRoute, calculateMultipleRoutes } =
    useRouteCalculation();

  const [source, setSource] = useState(initialSource || '');
  const [destinations, setDestinations] = useState(['']);
  const [vehicleType, setVehicleType] = useState('car');
  const [mode, setMode] = useState('single'); // 'single' or 'multi'
  const [selectedRoute, setSelectedRoute] = useState(null);

  const VEHICLE_TYPES = [
    { id: 'car', label: '🚗 Car', description: 'Fastest' },
    { id: 'bike', label: '🚴 Bike', description: 'Eco-friendly' },
    { id: 'e-bike', label: '🔋 E-Bike', description: 'Low emission' },
    { id: 'bus', label: '🚌 Bus', description: 'economical' },
    { id: 'walk', label: '🚶 Walk', description: 'Healthy' },
  ];

  const handleAddDestination = () => {
    setDestinations([...destinations, '']);
  };

  const handleRemoveDestination = (index) => {
    if (destinations.length > 1) {
      setDestinations(destinations.filter((_, i) => i !== index));
    }
  };

  const handleDestinationChange = (index, value) => {
    const newDestinations = [...destinations];
    newDestinations[index] = value;
    setDestinations(newDestinations);
  };

  const handleCalculateRoutes = async () => {
    if (!source) {
      alert('Please enter a source location');
      return;
    }

    if (mode === 'single') {
      if (!destinations[0]) {
        alert('Please enter a destination');
        return;
      }
      const result = await calculateSingleRoute(source, destinations[0], vehicleType);
      if (result && onRoutesCalculated) {
        onRoutesCalculated([result]);
      }
    } else {
      const validDests = destinations.filter(d => d.trim());
      if (validDests.length === 0) {
        alert('Please enter at least one destination');
        return;
      }
      const results = await calculateMultipleRoutes(source, validDests, vehicleType);
      if (results && onRoutesCalculated) {
        onRoutesCalculated(results);
      }
    }
  };

  // Notify parent about route calculations
  useEffect(() => {
    if (routes && routes.length > 0 && onRoutesCalculated) {
      onRoutesCalculated(routes);
    }
  }, [routes, onRoutesCalculated]);

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <Navigation size={20} />
          Route Creator
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Mode Selector */}
        <div className="flex gap-2">
          <Button
            variant={mode === 'single' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setMode('single')}
            className="flex-1"
          >
            Single Route
          </Button>
          <Button
            variant={mode === 'multi' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setMode('multi')}
            className="flex-1"
          >
            Multi Route
          </Button>
        </div>

        {/* Source Location */}
        <div>
          <label className="text-sm font-medium block mb-1">Source Location</label>
          <Input
            placeholder="Enter source address (e.g., Delhi)"
            value={source}
            onChange={(e) => setSource(e.target.value)}
            className="text-sm"
          />
        </div>

        {/* Destinations */}
        <div>
          <div className="flex justify-between items-center mb-2">
            <label className="text-sm font-medium">
              Destination{mode === 'multi' ? 's' : ''}
            </label>
            {mode === 'multi' && (
              <Button
                onClick={handleAddDestination}
                variant="ghost"
                size="sm"
                className="h-6 text-xs"
              >
                <Plus size={14} className="mr-1" />
                Add
              </Button>
            )}
          </div>
          <div className="space-y-2">
            {destinations.map((dest, idx) => (
              <div key={idx} className="flex gap-2">
                <Input
                  placeholder={`Destination ${idx + 1} (e.g., Mumbai)`}
                  value={dest}
                  onChange={(e) => handleDestinationChange(idx, e.target.value)}
                  className="text-sm flex-1"
                />
                {mode === 'multi' && destinations.length > 1 && (
                  <Button
                    onClick={() => handleRemoveDestination(idx)}
                    variant="ghost"
                    size="sm"
                    className="h-9 w-9 p-0"
                  >
                    <X size={16} />
                  </Button>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Vehicle Type */}
        <div>
          <label className="text-sm font-medium block mb-2">Vehicle Type</label>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
            {VEHICLE_TYPES.map(vehicle => (
              <Button
                key={vehicle.id}
                variant={vehicleType === vehicle.id ? 'default' : 'outline'}
                size="sm"
                onClick={() => setVehicleType(vehicle.id)}
                className="text-xs flex-col h-auto py-2 justify-start"
              >
                <span className="text-base">{vehicle.label.split(' ')[0]}</span>
                <span className="text-xs opacity-70">{vehicle.description}</span>
              </Button>
            ))}
          </div>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200">
            <p className="text-xs text-red-700 flex items-center gap-2">
              <AlertCircle size={14} />
              {error}
            </p>
          </div>
        )}

        {/* Calculate Button */}
        <Button
          onClick={handleCalculateRoutes}
          disabled={loading || !source}
          className="w-full"
        >
          {loading ? (
            <>
              <Loader size={16} className="mr-2 animate-spin" />
              Calculating Routes...
            </>
          ) : (
            <>
              <ArrowRight size={16} className="mr-2" />
              Calculate Routes
            </>
          )}
        </Button>

        {/* Results */}
        {!loading && routes && routes.length > 0 && (
          <div className="space-y-2">
            <p className="text-sm font-medium">Found {routes.length} Route(s)</p>
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {routes.map((route, idx) => (
                <div
                  key={idx}
                  className={`p-2 rounded-lg border cursor-pointer transition ${
                    selectedRoute === idx
                      ? 'border-primary bg-blue-50'
                      : 'border-gray-200 hover:border-primary hover:bg-gray-50'
                  }`}
                  onClick={() => {
                    setSelectedRoute(idx);
                    onRouteSelected?.(route);
                  }}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <p className="text-xs font-semibold">
                        Route {idx + 1} {route.color && <span style={{ color: route.color }}>●</span>}
                      </p>
                      {route.distance && (
                        <p className="text-xs text-gray-600">Distance: {route.distance} km</p>
                      )}
                      {route.duration && (
                        <p className="text-xs text-gray-600">Duration: {route.duration}</p>
                      )}
                    </div>
                    <Badge variant="outline" className="text-xs">
                      {route.mode || 'Route'}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
