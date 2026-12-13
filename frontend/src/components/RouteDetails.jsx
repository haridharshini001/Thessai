import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Clock,
  CreditCard,
  Activity,
  TrendingUp,
  AlertTriangle,
  Route as RouteIcon,
} from "lucide-react";

const EMISSION_FACTORS = {
  car: 0.21,
  suv: 0.28,
  bus: 0.089,
  train: 0.041,
  flight: 0.255,
  motorcycle: 0.103,
  bike: 0.103,
  ev: 0.053,
  bicycle: 0.0,
  walk: 0.0,
};

const FUEL_EFFICIENCY = {
  car: 20,
  suv: 14,
  bike: 50,
  motorcycle: 50,
  bus: 6,
  ev: 0,
  bicycle: 0,
  walk: 0,
};

const COST_PER_KM = {
  ev: 1.5,
  bus: 2.5,
  train: 1.2,
  bicycle: 0,
  walk: 0,
};

const FUEL_PRICE = 104.0;

const calculateEmissions = (distance, vehicleType) => {
  const factor = EMISSION_FACTORS[vehicleType] || EMISSION_FACTORS.car;
  return (Number(distance) * factor).toFixed(2);
};

const calculateFuelCost = (distance, vehicleType, customMileage = null) => {
  const dist = Number(distance);
  if (COST_PER_KM[vehicleType] !== undefined) {
    return (dist * COST_PER_KM[vehicleType]).toFixed(2);
  }
  const efficiency =
    (customMileage && customMileage[vehicleType]) ||
    FUEL_EFFICIENCY[vehicleType] ||
    14;
  if (efficiency === 0) return "0.00";
  return ((dist / efficiency) * FUEL_PRICE).toFixed(2);
};

const formatDuration = (totalMinutes) => {
  if (totalMinutes < 60) return `${totalMinutes} min`;
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`;
};

export function RouteDetails({
  destinationRoutes = [],
  selectedRoute: selectedRouteProp,
  onSelectRoute,
  vehicleType,
  userMileage = null,
  locations = [],
  showNearby,
  onToggleNearby,
  nearbyPlacesCount,
  nearbyLoading,
  selectedNearbyCategory,
  onSelectNearbyCategory,
  isNavigating,
  onStartNavigation,
  onStopNavigation,
  routeAnalysis = {},
}) {
  if (!destinationRoutes?.length) return null;

  const originName = locations?.[0]?.name?.split(",")[0] || "Origin";

  return (
    <div className="w-full max-h-[560px] space-y-5 overflow-y-auto pb-5 pr-1 no-scrollbar">
      {destinationRoutes.map((destGroup) => {
        const activeRoute = destGroup.routes?.[destGroup.selectedRouteIdx];
        if (!activeRoute) return null;

        const destinationName = destGroup.name?.split(",")[0] || "Destination";
        const analysis = routeAnalysis[activeRoute.id];
        const color = destGroup.color || "hsl(var(--primary))";

        return (
          <section
            key={destGroup.id}
            className="rounded-2xl border border-slate-200 p-4 shadow-sm"
            style={{ backgroundColor: "#FDF8F5" }}
          >
            {/* Origin & Destination Header */}
            <div className="mb-4 flex items-start gap-3">
              <span
                className="mt-1 h-3 w-3 shrink-0 rounded-full ring-4 ring-primary/10"
                style={{ backgroundColor: color }}
              />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="truncate text-base font-bold tracking-tight text-slate-900">
                    {originName} → {destinationName}
                  </h3>
                  {activeRoute.waypointCount > 0 && (
                    <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-bold text-blue-700">
                      +{activeRoute.waypointCount} stop
                      {activeRoute.waypointCount > 1 ? "s" : ""}
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs font-medium text-slate-600">
                  {activeRoute.distance} km · {formatDuration(activeRoute.duration)} total journey
                </p>
              </div>
            </div>

            {/* Route Cards - Horizontal Bottom Right */}
            <div className="fixed bottom-6 right-6 z-50 w-auto max-w-[calc(100vw-420px)] overflow-x-auto no-scrollbar pointer-events-auto bg-slate-50/60 backdrop-blur-md p-3 rounded-[20px] shadow-lg border border-white/50 hidden md:block">
              <div className="flex flex-row flex-nowrap gap-4">
                {(destGroup.routes || []).map((route, idx) => {
                  const isSelected = destGroup.selectedRouteIdx === idx;
                  
                  return (
                    <Card
                      key={route.id || idx}
                      onClick={() => onSelectRoute && onSelectRoute(destGroup.id, idx)}
                      className={`w-[240px] p-4 cursor-pointer transition-all duration-300 rounded-[16px] border-none flex-shrink-0 ${
                        isSelected
                        ? "shadow-md ring-2 ring-opacity-60 scale-[1.02]"
                        : "shadow-sm hover:scale-[1.01]"
                      }`}
                      style={{ 
                        backgroundColor: isSelected ? "#F4F0FA" : "#FDF8F5",
                        ...(isSelected ? { '--tw-ring-color': destGroup.color } : {})
                      }}
                    >
                      <div className="space-y-2 overflow-hidden">
                        <div className="flex items-center justify-between gap-4">
                          <div className="min-w-0 flex-1">
                            <p 
                              className="text-sm font-bold text-slate-900 capitalize flex items-center gap-1 truncate"
                              title={route.label ? route.label : route.vehicle}
                            >
                              {route.label ? route.label : route.vehicle}
                            </p>
                            <p className="text-xs text-slate-600 flex items-center gap-1 mt-1">
                              <Clock size={12} />
                              {formatDuration(route.duration)}
                            </p>
                          </div>
                          <div className="text-right shrink-0">
                            <p className="text-sm font-bold text-slate-700">
                              ₹{calculateFuelCost(route.distance, route.vehicle || vehicleType, userMileage)}
                            </p>
                            <p className="text-[10px] text-slate-500 whitespace-nowrap mt-1">
                              {calculateEmissions(route.distance, route.vehicle || vehicleType)} kg CO₂
                            </p>
                          </div>
                        </div>

                        {(() => {
                          const labelIconMap = {
                            'Optimal Route': { icon: '🎯', color: destGroup.color },
                            'Scenic Route': { icon: '🏔️', color: '#16a34a' },
                            'Best for Bike rides': { icon: '🏍️', color: '#ea580c' },
                            'Best during current weather': { icon: '🌤️', color: '#0284c7' },
                          };
                          const meta = labelIconMap[route.label] || { icon: '🛣️', color: destGroup.color };
                          
                          return (
                            <div
                              className={`w-full text-center flex items-center justify-center gap-1.5 text-[10px] font-bold rounded-full mt-3 py-1.5 transition-all ${
                                isSelected
                                  ? 'text-white shadow-sm'
                                  : 'text-slate-500 bg-slate-100'
                              }`}
                              style={isSelected ? { backgroundColor: meta.color } : {}}
                            >
                              <span>{meta.icon}</span>
                              <span className="truncate">{route.label || 'Route'}</span>
                            </div>
                          );
                        })()}
                      </div>
                    </Card>
                  );
                })}
              </div>
            </div>

            {/* Route Analysis Section */}
            {analysis && (
              <div className="mt-4 space-y-3">
                {analysis.error ? (
                  <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs italic text-slate-600">
                    <Activity size={14} />
                    {analysis.message}
                  </div>
                ) : (
                  <>
                    <div className="flex items-center gap-2">
                      <Activity size={15} style={{ color }} />
                      <h4 className="text-sm font-semibold text-slate-900">
                        Route & Traffic Analysis
                      </h4>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
                        <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                          <TrendingUp size={12} />
                          Traffic status
                        </div>
                        <p
                          className={`mt-2 text-sm font-bold ${
                            ["Heavy", "Very Heavy"].includes(analysis.traffic?.level)
                              ? "text-red-600"
                              : "text-slate-900"
                          }`}
                          style={
                            !["Heavy", "Very Heavy"].includes(analysis.traffic?.level)
                              ? { color }
                              : undefined
                          }
                        >
                          {analysis.traffic?.level || "Unknown"}
                        </p>
                        {analysis.traffic?.estimated_delay_min > 0 && (
                          <p className="mt-1 text-[10px] text-slate-500">
                            +{analysis.traffic.estimated_delay_min} min delay
                          </p>
                        )}
                      </div>

                      <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
                        <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                          <CreditCard size={12} />
                          Toll analysis
                        </div>
                        <p className="mt-2 text-sm font-bold text-slate-900">
                          {analysis.tolls?.has_tolls
                            ? `₹${analysis.tolls.total_amount}`
                            : "No Tolls"}
                        </p>
                        <p className="mt-1 text-[10px] text-slate-500">
                          {analysis.tolls?.toll_points?.length || 0} locations
                        </p>
                      </div>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm">
                      {[
                        ["Road Condition", analysis.traffic?.road_condition],
                        ["Speed Impact", analysis.traffic?.speed_impact],
                        ["Peak Hours", analysis.traffic?.peak_hours],
                      ].map(([label, value]) => (
                        <div
                          key={label}
                          className="flex items-center justify-between gap-4 border-b border-slate-100 py-2 last:border-0 last:pb-0 first:pt-0"
                        >
                          <span className="text-xs font-medium text-slate-500">
                            {label}
                          </span>
                          <span className="text-right text-xs font-bold text-slate-900">
                            {value || "—"}
                          </span>
                        </div>
                      ))}
                    </div>

                    {analysis.recommendations?.length > 0 && (
                      <div className="rounded-xl border border-blue-200 bg-blue-50 p-3.5">
                        <div className="mb-2 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-blue-700">
                          <AlertTriangle size={12} />
                          Travel recommendations
                        </div>
                        <ul className="space-y-1.5">
                          {analysis.recommendations.map((rec, rIdx) => (
                            <li
                              key={rIdx}
                              className="flex items-start gap-2 text-xs leading-relaxed text-slate-700"
                            >
                              <span className="mt-1 text-blue-600">•</span>
                              {rec}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            {/* Navigation Steps */}
            {activeRoute.steps?.length > 0 && (
              <div className="mt-4 rounded-xl border border-slate-200 p-4" style={{ backgroundColor: "#FDF8F5" }}>
                <h4 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <RouteIcon size={15} style={{ color }} />
                  Turn-by-turn Navigation
                </h4>
                <div className="max-h-52 space-y-3 overflow-y-auto pr-1 no-scrollbar">
                  {activeRoute.steps.map((step, sIdx) => (
                    <div
                      key={sIdx}
                      className="flex gap-3 border-b border-slate-200/60 pb-3 last:border-0 last:pb-0"
                    >
                      <div
                        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white"
                        style={{ backgroundColor: color }}
                      >
                        {sIdx + 1}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p
                          className="text-xs font-medium leading-relaxed text-slate-800"
                          dangerouslySetInnerHTML={{ __html: step.instruction }}
                        />
                        {step.distance > 0 && (
                          <div className="mt-1.5 flex gap-2">
                            <span className="rounded-md bg-slate-200 px-1.5 py-0.5 text-[10px] text-slate-700">
                              {step.distanceRemaining?.text}
                            </span>
                            <span className="text-[10px] text-slate-600">
                              {Math.round((step.duration || 0) / 60)} min
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="mt-4">
              {!isNavigating ? (
                <Button
                  onClick={() => onStartNavigation(false)}
                  className="h-11 w-full rounded-xl font-bold shadow-sm text-white border-none"
                  style={{ backgroundColor: color }}
                >
                  🚀 Live Nav
                </Button>
              ) : (
                <Button
                  onClick={onStopNavigation}
                  variant="destructive"
                  className="h-11 w-full rounded-xl font-bold border-none"
                >
                  🛑 Stop Navigation
                </Button>
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}