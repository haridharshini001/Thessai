import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Leaf, AlertCircle, TrendingDown, Loader } from 'lucide-react';
import { useCarbonCalculation } from '@/hooks/useCarbonCalculation';

/**
 * Carbon Emission Comparison Component
 * Shows carbon emissions for different vehicle types and routes
 */
export default function CarbonEmissionComparison({
  distance = 100,
  passengers = 1,
  onRecommendationSelected = null,
}) {
  const { result, loading, error, compareEmissions, getRecommendation } = useCarbonCalculation();
  const [distanceKm, setDistanceKm] = useState(distance);
  const [passengerCount, setPassengerCount] = useState(passengers);
  const [chartData, setChartData] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [selectedVehicle, setSelectedVehicle] = useState('car');

  // Sync state with props
  useEffect(() => {
    setDistanceKm(distance);
  }, [distance]);

  useEffect(() => {
    setPassengerCount(passengers);
  }, [passengers]);

  // Update chart data when distance or passengers change
  useEffect(() => {
    const comparison = compareEmissions(distanceKm, passengerCount);
    const data = Object.entries(comparison).map(([type, values]) => ({
      name: type.charAt(0).toUpperCase() + type.slice(1).replace('-', ' '),
      emissions: values.total_emissions,
      perPerson: values.per_person,
      type,
    }));
    setChartData(data);

    // Get recommendations
    const recs = getRecommendation(distanceKm);
    setRecommendations(recs);
  }, [distanceKm, passengerCount, compareEmissions, getRecommendation]);

  // Calculate savings
  const carEmissions = compareEmissions(distanceKm, passengerCount)?.car?.total_emissions || 0;
  const selectedEmissions = compareEmissions(distanceKm, passengerCount)?.[selectedVehicle]?.total_emissions || 0;
  const savings = carEmissions - selectedEmissions;
  const savingsPercent = carEmissions ? ((savings / carEmissions) * 100).toFixed(1) : "0.0";

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <Leaf size={20} className="text-green-600" />
          Carbon Emission Comparison
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Input Controls */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-sm font-medium block mb-1">Distance (km)</label>
            <Input
              type="number"
              min="1"
              max="1000"
              value={distanceKm}
              onChange={(e) => setDistanceKm(e.target.value === '' ? '' : parseFloat(e.target.value))}
              className="text-sm"
            />
          </div>
          <div>
            <label className="text-sm font-medium block mb-1">Passengers</label>
            <Input
              type="number"
              min="1"
              max="50"
              value={passengerCount}
              onChange={(e) => setPassengerCount(e.target.value === '' ? '' : parseInt(e.target.value))}
              className="text-sm"
            />
          </div>
        </div>

        {/* Savings Summary */}
        <div className="p-3 rounded-lg bg-green-500/10 border border-green-500/20">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs text-green-600 dark:text-green-400 font-medium">
                💚 Emission Savings vs Car
              </p>
              <p className="text-sm font-bold text-green-700 dark:text-green-300 mt-1">
                {(Number(savings) || 0).toFixed(2)} kg CO2 ({savingsPercent}%)
              </p>
              <p className="text-xs text-green-600/80 dark:text-green-400/80 mt-1">
                By choosing {selectedVehicle} instead of car
              </p>
            </div>
            <TrendingDown size={24} className="text-green-600 dark:text-green-400" />
          </div>
        </div>

        {/* Chart */}
        {chartData.length > 0 && (
          <div className="rounded-lg border p-3">
            <p className="text-xs font-medium mb-2">Emissions by Vehicle Type ({distanceKm} km)</p>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="name" angle={-45} textAnchor="end" height={80} tick={{ fontSize: 11 }} />
                <YAxis label={{ value: 'CO2 (kg)', angle: -90, position: 'insideLeft' }} tick={{ fontSize: 11 }} />
                <Tooltip
                  formatter={(value) => `${(Number(value) || 0).toFixed(2)} kg`}
                  contentStyle={{
                    backgroundColor: 'hsl(var(--card))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '12px',
                    fontSize: '12px',
                    color: 'hsl(var(--card-foreground))',
                  }}
                  itemStyle={{ color: 'hsl(var(--card-foreground))' }}
                />
                <Bar dataKey="emissions" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Recommendations */}
        {recommendations.length > 0 && (
          <div>
            <p className="text-sm font-medium mb-2 flex items-center gap-2">
              💡 Recommendations
            </p>
            <div className="space-y-2">
              {recommendations.slice(0, 3).map((rec, idx) => (
                <Button
                  key={idx}
                  variant={selectedVehicle === rec.type ? 'default' : 'outline'}
                  className="w-full justify-start text-left text-xs h-auto py-2"
                  onClick={() => {
                    setSelectedVehicle(rec.type);
                    onRecommendationSelected?.(rec);
                  }}
                >
                  <div className="flex-1">
                    <span className="text-lg mr-2">{rec.emoji}</span>
                    <span className="font-semibold capitalize">{rec.type.replace('-', ' ')}</span>
                    <p className="text-xs opacity-75">{rec.reason}</p>
                    <p className="text-xs opacity-60 mt-1">
                      CO2: {rec.emissions} kg
                    </p>
                  </div>
                </Button>
              ))}
            </div>
          </div>
        )}

        {/* Detailed Breakdown */}
        <div className="rounded-lg border p-3 bg-card">
          <p className="text-sm font-medium mb-2 text-foreground">Detailed Breakdown</p>
          <div className="space-y-2 text-xs">
            {chartData.map((item) => (
              <div key={item.type} className="flex items-center justify-between p-2 rounded bg-muted/50 border border-border/50">
                <span className="font-medium capitalize text-foreground">{item.name}</span>
                <div className="text-right">
                  <p className="text-foreground">Total: {(Number(item.emissions) || 0).toFixed(2)} kg</p>
                  <p className="text-muted-foreground">Per person: {(Number(item.perPerson) || 0).toFixed(2)} kg</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Info */}
        <div className="p-3 rounded-lg bg-blue-500/10 border border-blue-500/20">
          <p className="text-xs text-blue-600 dark:text-blue-400">
            📊 Compare carbon emissions for different transportation methods. Lower emissions are better!
          </p>
        </div>
      </CardContent>
    </Card>
  );
};
