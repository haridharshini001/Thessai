import { Card } from "@/components/ui/card";
import { Loader2, X } from "lucide-react";

/**
 * getNearbyIcon - Return appropriate emoji for nearby place category
 */
const getNearbyIcon = (category) => {
  switch (category) {
    case "restaurant":
      return "🍽️";
    case "hospital":
      return "⚕️";
    case "fuel":
      return "⛽";
    default:
      return "📍";
  }
};

/**
 * NearbyPlaces - Sidebar showing nearby restaurants, hospitals, fuel stations
 * Displays locations with coordinates and category filtering
 */
export function NearbyPlaces({ places, loading, category, onCategoryChange }) {
  const categoryLabel = {
    restaurant: "Restaurants",
    hospital: "Hospitals",
    fuel: "Fuel Stations",
  }[category] || "Places";

  return (
    <div className="fixed right-0 top-20 bottom-0 w-full md:w-80 z-40 bg-white/95 backdrop-blur-xl border-l border-slate-200 shadow-2xl rounded-l-3xl overflow-hidden flex flex-col">
      {/* Header */}
      <div className="p-5 border-b border-slate-100 bg-white/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-base font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
            {getNearbyIcon(category)} {categoryLabel}
          </h3>
          <span className="text-[10px] bg-purple-600 text-white px-2.5 py-1 rounded-full font-bold shadow-sm">
            {places.length} FOUND
          </span>
        </div>
        <p className="text-xs font-medium text-slate-500">
          Showing places near your destination
        </p>
      </div>

      {/* Content */}
      <div className="overflow-y-auto flex-1 p-4 no-scrollbar">
        {loading ? (
          <div className="flex flex-col items-center justify-center h-full gap-3">
            <Loader2 className="animate-spin text-purple-600" size={28} />
            <p className="text-xs font-bold uppercase tracking-widest text-slate-400">Scanning area...</p>
          </div>
        ) : places.length > 0 ? (
          <div className="space-y-3">
            {places.map((place) => (
              <Card
                key={place.id}
                className="group w-full cursor-pointer rounded-2xl border border-slate-200/60 p-4 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-purple-300 hover:shadow-md"
                style={{ backgroundColor: "#FDF8F5" }} // Using your Sandal theme color
              >
                <div className="flex flex-col gap-3">
                  
                  {/* Top Row: Icon & Category Label */}
                  <div className="flex items-start justify-between">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white border border-slate-100 shadow-sm text-xl transition-transform duration-300 group-hover:scale-110 group-hover:shadow-purple-100">
                      {getNearbyIcon(place.category)}
                    </div>
                    <div className="text-[9px] font-bold uppercase tracking-widest text-purple-700 bg-purple-100/80 px-2.5 py-1 rounded-full">
                      {place.category}
                    </div>
                  </div>

                  {/* Middle: Title */}
                  <h3 className="text-sm font-bold text-slate-800 leading-snug pr-2 group-hover:text-purple-700 transition-colors">
                    {place.name}
                  </h3>

                  {/* Bottom: Coordinates formatted nicely */}
                  <div className="flex items-center gap-2 pt-1 border-t border-slate-200/50">
                    <span className="text-[9px] font-bold uppercase tracking-widest bg-slate-200/50 text-slate-500 px-1.5 py-0.5 rounded">
                      COORD
                    </span>
                    <p className="text-[11px] font-mono font-semibold text-slate-500">
                      {place.lat.toFixed(4)}, {place.lng.toFixed(4)}
                    </p>
                  </div>

                </div>
              </Card>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-center gap-2">
            <span className="text-3xl grayscale opacity-50">📭</span>
            <p className="text-sm font-bold text-slate-600">No places found</p>
            <p className="text-xs font-medium text-slate-400">Try selecting a different category</p>
          </div>
        )}
      </div>

      {/* Footer Info */}
      <div className="p-3 border-t border-slate-100 bg-slate-50/50 text-center text-[10px] font-bold uppercase tracking-widest text-slate-400">
        Data from OpenStreetMap
      </div>
    </div>
  );
}