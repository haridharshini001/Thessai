import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { MapPin, Loader, AlertCircle, ChevronRight, Star } from 'lucide-react';
import { useNearbySearch } from '@/hooks/useNearbySearch';
import { useGooglePlaces } from '@/hooks/useGooglePlaces';

/**
 * Nearby Places Search Component
 * Shows nearby places within a radius and allows filtering by category
 */
export const NearbyPlacesSearch = ({
  location = null,
  radius = 5,
  onPlaceSelect = null,
  maxHeight = '400px',
  useGoogle = true, // Default to true for "good fetching"
}) => {
  const osmSearch = useNearbySearch();
  const googleSearch = useGooglePlaces();
  
  const { nearbyPlaces, loading, error, searchByCategory } = useGoogle ? googleSearch : osmSearch;
  
  const [selectedCategories, setSelectedCategories] = useState([]);
  const [filteredPlaces, setFilteredPlaces] = useState([]);

  const CATEGORIES = [
    { id: 'restaurant', label: 'Restaurants', icon: '🍽️' },
    { id: 'hospital', label: 'Hospitals', icon: '🏥' },
    { id: 'bank', label: 'Banks', icon: '🏦' },
    { id: 'hotel', label: 'Hotels', icon: '🏨' },
    { id: 'pharmacy', label: 'Pharmacies', icon: '💊' },
    { id: 'cafe', label: 'Cafes', icon: '☕' },
    { id: 'school', label: 'Schools', icon: '🎓' },
    { id: 'park', label: 'Parks', icon: '🌳' },
    { id: 'shop', label: 'Shops', icon: '🛍️' },
  ];

  // Auto-search when location or radius changes
  useEffect(() => {
    if (location && selectedCategories.length > 0) {
      searchByCategory(location.lat, location.lng, radius, selectedCategories);
    } else {
      setFilteredPlaces([]);
    }
  }, [location, radius, selectedCategories, searchByCategory]);

  // Update filtered list whenever nearbyPlaces changes
  useEffect(() => {
    setFilteredPlaces(nearbyPlaces);
  }, [nearbyPlaces]);

  const handleCategoryToggle = (categoryId) => {
    setSelectedCategories(prev =>
      prev.includes(categoryId)
        ? prev.filter(c => c !== categoryId)
        : [...prev, categoryId]
    );
  };

  return (
    <Card className="w-full shadow-md border-primary/10">
      <CardHeader className="bg-primary/5 pb-4">
        <CardTitle className="flex items-center justify-between text-lg">
          <div className="flex items-center gap-2">
            <MapPin size={20} className="text-primary" />
            Nearby Places
          </div>
          <Badge variant="outline" className="text-[10px] font-normal uppercase tracking-wider">
            {useGoogle ? 'Powered by Google' : 'Powered by OSM'}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4 pt-4">
        {/* Category Selection */}
        <div>
          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block mb-3">
            Explore Categories
          </label>
          <div className="grid grid-cols-3 gap-2">
            {CATEGORIES.map(cat => (
              <Button
                key={cat.id}
                variant={selectedCategories.includes(cat.id) ? 'default' : 'outline'}
                size="sm"
                onClick={() => handleCategoryToggle(cat.id)}
                className={`text-xs justify-start h-9 transition-all duration-200 ${
                  selectedCategories.includes(cat.id) 
                    ? 'shadow-sm scale-[1.02]' 
                    : 'hover:bg-primary/5'
                }`}
              >
                <span className="mr-2 text-sm">{cat.icon}</span>
                {cat.label}
              </Button>
            ))}
          </div>
        </div>

        {/* Location Info */}
        {!location && (
          <div className="p-4 rounded-xl bg-orange-50 border border-orange-100">
            <p className="text-xs text-orange-700 flex items-center gap-2">
              <AlertCircle size={16} />
              Please enable location to search nearby places
            </p>
          </div>
        )}

        {/* Loading State */}
        {loading && (
          <div className="flex flex-col items-center justify-center py-12 bg-muted/30 rounded-xl border border-dashed">
            <Loader size={24} className="animate-spin text-primary mb-3" />
            <span className="text-xs font-medium text-muted-foreground">Searching with Google Intelligence...</span>
          </div>
        )}

        {/* Error State */}
        {error && !loading && (
          <div className="p-4 rounded-xl bg-destructive/10 border border-destructive/20">
            <p className="text-xs text-destructive flex items-center gap-2">
              <AlertCircle size={16} />
              {error}
            </p>
          </div>
        )}

        {/* Places List */}
        {!loading && filteredPlaces.length > 0 && (
          <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
            <div className="flex items-center justify-between mb-3 px-1">
              <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">
                Results ({filteredPlaces.length})
              </p>
              <span className="text-[10px] bg-primary/10 text-primary px-2 py-0.5 rounded-full font-bold">
                {radius} KM RANGE
              </span>
            </div>
            <ScrollArea style={{ height: maxHeight }} className="rounded-xl border bg-card">
              <div className="p-2 space-y-2">
                {filteredPlaces.map(place => (
                  <div
                    key={place.id || place.osmId}
                    className="group p-3 rounded-lg border border-transparent hover:border-primary/20 hover:bg-primary/5 cursor-pointer transition-all duration-200"
                    onClick={() => onPlaceSelect?.(place)}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-0.5">
                          <h4 className="text-sm font-bold group-hover:text-primary transition-colors">
                            {place.name}
                          </h4>
                          {place.rating && (
                            <div className="flex items-center gap-0.5 bg-yellow-100 text-yellow-700 px-1.5 py-0.5 rounded text-[10px] font-bold">
                              <Star size={10} fill="currentColor" />
                              {place.rating}
                            </div>
                          )}
                        </div>
                        <p className="text-[11px] text-muted-foreground capitalize font-medium">
                          {place.category} • {place.distance} km away
                        </p>
                        {place.address && (
                          <p className="text-[10px] text-muted-foreground mt-1 line-clamp-1 italic">
                            {place.address}
                          </p>
                        )}
                      </div>
                      <div className="h-8 w-8 rounded-full bg-primary/5 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                        <ChevronRight size={16} className="text-primary" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </div>
        )}

        {/* Empty State */}
        {!loading && selectedCategories.length > 0 && filteredPlaces.length === 0 && (
          <div className="text-center py-12 bg-muted/20 rounded-xl border border-dashed">
            <MapPin size={32} className="mx-auto text-muted-foreground/30 mb-3" />
            <p className="text-sm font-bold text-muted-foreground">No places found</p>
            <p className="text-xs text-muted-foreground/60 mt-1 max-w-[200px] mx-auto">
              Try increasing the search radius in the location tab.
            </p>
          </div>
        )}

        {/* No Category Selected State */}
        {selectedCategories.length === 0 && (
          <div className="text-center py-12 bg-muted/10 rounded-xl border border-dashed">
            <div className="flex justify-center gap-2 mb-3">
              <div className="w-2 h-2 rounded-full bg-primary/20 animate-pulse" />
              <div className="w-2 h-2 rounded-full bg-primary/40 animate-pulse delay-75" />
              <div className="w-2 h-2 rounded-full bg-primary/20 animate-pulse delay-150" />
            </div>
            <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">
              Ready to Explore
            </p>
            <p className="text-[10px] text-muted-foreground/60 mt-2">
              Select a category above to find the best spots
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

