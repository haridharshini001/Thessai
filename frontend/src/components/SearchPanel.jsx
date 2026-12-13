import { Button } from "@/components/ui/button";
import { MapPin, Plus, Trash2, AlertCircle, Loader2 } from "lucide-react";

/**
 * SearchPanel - Top floating search and location input
 * Allows users to enter source and multiple destinations
 */
export function SearchPanel({
  locations,
  onLocationChange,
  onAddDestination,
  onRemoveDestination,
  loading,
  onSearch,
  error,
  vehicleType,
  onVehicleTypeChange,
}) {
  return (
    <div className="w-full space-y-3">
      {/* Error Alert */}
      {error && (
        <div className="flex gap-2 p-3 rounded-xl bg-red-50/80 dark:bg-red-950/30 border border-red-200/50 dark:border-red-800/50 backdrop-blur-sm">
          <AlertCircle size={16} className="text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
          <p className="text-xs text-red-700 dark:text-red-300">{error}</p>
        </div>
      )}

      {/* Vehicle Type Selector */}
      <div className="flex gap-2">
        {["car", "bike", "bus"].map((type) => (
          <Button
            key={type}
            variant={vehicleType === type ? "default" : "outline"}
            size="sm"
            onClick={() => onVehicleTypeChange(type)}
            className={`flex-1 capitalize rounded-full text-xs font-bold transition-all duration-300 ${
              vehicleType === type
                ? "bg-[#D4AF37] hover:bg-[#B8962E] text-white shadow-lg"
                : "bg-[#F1F5F9] text-[#64748B] hover:text-[#0F172A] border border-[#E2E8F0]"
            }`}
          >
            {type === "car" ? "🚗" : type === "bike" ? "🚴" : "🚌"} {type}
          </Button>
        ))}
      </div>

      {/* Location Inputs */}
      <div className="space-y-2">
        {locations.map((location, idx) => (
          <div key={location.id} className="flex gap-2">
            <div className="relative flex-1">
              <MapPin
                size={16}
                className={`absolute left-3 top-1/2 -translate-y-1/2 ${
                  idx === 0 ? "text-[#D4AF37]" : "text-[#B8962E]"
                }`}
              />
              <input
                type="text"
                placeholder={idx === 0 ? "From (source)" : `To (destination ${idx})`}
                value={location.name}
                onChange={(e) => onLocationChange(idx, e.target.value)}
                onKeyPress={(e) => {
                  if (e.key === "Enter") onSearch();
                }}
                className="w-full pl-9 pr-4 py-2 h-10 text-sm bg-[#F1F5F9] border border-[#E2E8F0] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#D4AF37] focus:border-transparent transition-all text-[#0F172A] placeholder:text-[#64748B]"
                disabled={loading}
              />
            </div>

            {/* Remove Button */}
            {locations.length > 2 && idx > 0 && (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => onRemoveDestination(idx)}
                className="h-10 w-10 text-red-600 dark:text-red-400 hover:bg-red-50/50 dark:hover:bg-red-950/30 rounded-lg transition-all"
                disabled={loading}
              >
                <Trash2 size={16} />
              </Button>
            )}
          </div>
        ))}
      </div>

      {/* Add Destination Button */}
      <Button
        variant="outline"
        size="sm"
        onClick={onAddDestination}
        className="w-full rounded-full border border-[#E2E8F0] text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9] transition-all font-bold"
        disabled={loading}
      >
        <Plus size={16} className="mr-1" />
        Add Stop
      </Button>

      {/* Search Button */}
      <Button
        onClick={onSearch}
        disabled={loading}
        className="w-full bg-gradient-to-b from-[#D4AF37] to-[#B8962E] hover:brightness-90 text-white font-bold rounded-full shadow-[0_4px_12px_rgba(212,175,55,0.3)] hover:shadow-[0_6px_16px_rgba(212,175,55,0.4)] transition-all duration-300 h-11"
        size="lg"
      >
        {loading ? (
          <>
            <Loader2 size={18} className="animate-spin mr-2" />
            Calculating routes...
          </>
        ) : (
          <>
            🗺️ Search Routes
          </>
        )}
      </Button>
    </div>
  );
}
