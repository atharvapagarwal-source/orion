
import React, { useEffect, useState } from 'react';
import {
  Zap, Sun, AlertTriangle, CloudSun, Database,
  Sparkles, TrendingUp, Cloud
} from 'lucide-react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, BarChart, Bar, Legend
} from 'recharts';
import { supabase } from '../lib/supabase';
import { Badge } from '../components/common/Badge';
import type { UserSession } from '../types';

const TARIFF = 7.88;
const DEFAULT_BUILDING_ID = 'industrial3';
const HOUR_WINDOW = 168;

type Reading = {
  timestamp: string;
  date: string;
  time: string;
  gridUsage: number;
  solarYield: number;
};

type EnergyRow = {
  timestamp_utc: string;
  grid_import_interval_kwh: number | null;
};

type SolarRow = {
  timestamp_utc: string;
  pv_roof_interval_kwh: number | null;
  pv_facade_interval_kwh: number | null;
};

interface EnergyViewProps {
  session?: UserSession;
}

export const EnergyView: React.FC<EnergyViewProps> = ({ session }) => {
  const activeTower =
    session?.towers.find((t) => t.code === session.selectedTower) || session?.towers[0];
  const buildingId = activeTower?.building_id || DEFAULT_BUILDING_ID;
  const noTowerAssigned = !!session && session.towers.length === 0;
  const [activeTab, setActiveTab] = useState<
    'hourly' | 'weekly' | 'solarVsGrid'
  >('hourly');

  const [readings, setReadings] = useState<Reading[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const [latestValidTimestamp, setLatestValidTimestamp] =
    useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const fetchEnergyData = async () => {
      if (noTowerAssigned) {
        setLoading(false);
        setReadings([]);
        return;
      }
      try {
        setError(null);

        if (!supabase) {
          throw new Error('Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to the local environment.');
        }

        // Find the latest non-zero electricity reading.
        const latestResult = await supabase
          .from('energy_readings')
          .select('timestamp_utc')
          .eq('building_id', buildingId)
          .gt('grid_import_interval_kwh', 0)
          .order('timestamp_utc', { ascending: false })
          .limit(1)
          .maybeSingle();

        if (latestResult.error) {
          throw new Error(latestResult.error.message);
        }

        if (!latestResult.data) {
          throw new Error(
            'No non-zero electricity readings were found for this building.'
          );
        }

        const anchorTimestamp = latestResult.data.timestamp_utc;
        const anchorTime = new Date(anchorTimestamp).getTime();

        // Seven days ending at the latest valid electricity reading.
        const startTimestamp = new Date(
          anchorTime - HOUR_WINDOW * 60 * 60 * 1000
        ).toISOString();

        const [energyResult, solarResult] = await Promise.all([
          supabase
            .from('energy_readings')
            .select('timestamp_utc, grid_import_interval_kwh')
            .eq('building_id', buildingId)
            .gte('timestamp_utc', startTimestamp)
            .lte('timestamp_utc', anchorTimestamp)
            .order('timestamp_utc', { ascending: true })
            .limit(HOUR_WINDOW),

          supabase
            .from('solar_readings')
            .select(
              'timestamp_utc, pv_roof_interval_kwh, pv_facade_interval_kwh'
            )
            .eq('building_id', buildingId)
            .gte('timestamp_utc', startTimestamp)
            .lte('timestamp_utc', anchorTimestamp)
            .order('timestamp_utc', { ascending: true })
            .limit(HOUR_WINDOW)
        ]);

        if (energyResult.error) {
          throw new Error(
            `Energy query failed: ${energyResult.error.message}`
          );
        }

        if (solarResult.error) {
          throw new Error(
            `Solar query failed: ${solarResult.error.message}`
          );
        }

        const energyRows = (energyResult.data || []) as EnergyRow[];
        const solarRows = (solarResult.data || []) as SolarRow[];

        const solarMap = new Map<string, number>();

        solarRows.forEach((row) => {
          const roof = Number(row.pv_roof_interval_kwh);
          const facade = Number(row.pv_facade_interval_kwh);

          const roofValid =
            row.pv_roof_interval_kwh !== null &&
            Number.isFinite(roof) &&
            roof >= 0;

          const facadeValid =
            row.pv_facade_interval_kwh !== null &&
            Number.isFinite(facade) &&
            facade >= 0;

          if (roofValid || facadeValid) {
            solarMap.set(
              row.timestamp_utc,
              (roofValid ? roof : 0) + (facadeValid ? facade : 0)
            );
          }
        });

        const merged: Reading[] = energyRows.map((row) => {
          const date = new Date(row.timestamp_utc);
          const grid = Number(row.grid_import_interval_kwh);

          return {
            timestamp: row.timestamp_utc,
            date: date.toISOString().slice(0, 10),
            time: date.toISOString().slice(11, 16),
            gridUsage:
              row.grid_import_interval_kwh !== null &&
                Number.isFinite(grid) &&
                grid >= 0
                ? grid
                : 0,
            solarYield: solarMap.get(row.timestamp_utc) ?? 0
          };
        });

        if (merged.length === 0) {
          throw new Error('No readings were found in the selected date range.');
        }

        if (!cancelled) {
          setReadings(merged);
          setLatestValidTimestamp(anchorTimestamp);
          setLastUpdated(new Date().toISOString());
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Unable to load database readings.'
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchEnergyData();

    const interval = window.setInterval(fetchEnergyData, 30000);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [buildingId, noTowerAssigned]);

  const latestDate =
    latestValidTimestamp
      ? new Date(latestValidTimestamp).toISOString().slice(0, 10)
      : null;

  const latestDayReadings = latestDate
    ? readings.filter((r) => r.date === latestDate)
    : [];

  const dailyGrid = latestDayReadings.reduce(
    (sum, r) => sum + r.gridUsage, 0
  );

  const dailySolar = latestDayReadings.reduce(
    (sum, r) => sum + r.solarYield, 0
  );

  const dailyCost = dailyGrid * TARIFF;
  const dailySavings = dailySolar * TARIFF;

  const peakSolar = latestDayReadings.reduce(
    (peak, r) => Math.max(peak, r.solarYield), 0
  );

  const hourlyData = readings.slice(-24);

  const groups = new Map<string, { grid: number; solar: number }>();

  readings.forEach((r) => {
    const current = groups.get(r.date) || { grid: 0, solar: 0 };
    current.grid += r.gridUsage;
    current.solar += r.solarYield;
    groups.set(r.date, current);
  });

  const weeklyData = Array.from(groups.entries()).map(
    ([date, values]) => ({
      day: date.slice(5),
      grid: Number(values.grid.toFixed(2)),
      solar: Number(values.solar.toFixed(2))
    })
  );

  const formattedDate = latestDate
    ? new Date(`${latestDate}T00:00:00Z`).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC'
    })
    : 'Not available';

  const formatCurrency = (value: number) =>
    value.toLocaleString('en-IN', {
      maximumFractionDigits: 2
    });

  if (noTowerAssigned) {
    return (
      <div className="glass-panel rounded-2xl p-10 border border-slate-200 text-center space-y-3">
        <Zap className="w-10 h-10 text-slate-400 mx-auto" />
        <h2 className="text-lg font-bold font-display text-slate-900">No Tower Assigned</h2>
        <p className="text-xs text-slate-500 max-w-md mx-auto">
          You do not have any tower assignments yet. Electricity &amp; Solar telemetry is scoped to assigned towers only.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">

      {/* Database status */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 text-slate-500">
          <Database className="w-4 h-4 text-teal-600" />
          <span>
            {activeTower ? `${activeTower.name} (${activeTower.code}) · ` : ''}
            Building: {buildingId}
          </span>
          <Badge variant={error ? 'warning' : 'success'}>
            {loading ? 'Loading' : error ? 'Fetch Error' : 'Connected'}
          </Badge>
        </div>

        <span className="text-slate-500">
          Last checked: {lastUpdated
            ? new Date(lastUpdated).toLocaleTimeString()
            : 'Not available'}
        </span>
      </div>

      {error && (
        <div className="p-4 rounded-xl border border-red-500/30 bg-red-950/30 text-sm text-red-300">
          <strong>Database error:</strong> {error}
        </div>
      )}

      {/* KPI cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">

        <div className="glass-panel p-4 rounded-2xl border border-amber-200 bg-amber-50">
          <div className="flex items-center justify-between text-amber-700 mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider">
              Latest Day Usage
            </span>
            <Zap className="w-4 h-4" />
          </div>
          <div className="text-2xl font-bold font-display text-slate-900">
            {loading ? '...' : `${dailyGrid.toFixed(2)} kWh`}
          </div>
          <span className="text-[11px] text-amber-700 font-semibold">
            {formattedDate}
          </span>
        </div>

        <div className="glass-panel p-4 rounded-2xl border border-slate-200">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider">
              Estimated Cost
            </span>
            <span className="text-xs font-mono text-teal-600 font-bold">₹</span>
          </div>
          <div className="text-2xl font-bold font-display text-slate-900">
            {loading ? '...' : `₹${formatCurrency(dailyCost)}`}
          </div>
          <span className="text-[11px] text-slate-500">
            Estimated · ₹{TARIFF}/kWh
          </span>
        </div>

        <div className="glass-panel p-4 rounded-2xl border border-emerald-200 bg-emerald-50">
          <div className="flex items-center justify-between text-emerald-700 mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider">
              Solar Generation
            </span>
            <Sun className="w-4 h-4" />
          </div>
          <div className="text-2xl font-bold font-display text-slate-900">
            {loading ? '...' : `${dailySolar.toFixed(2)} kWh`}
          </div>
          <span className="text-[11px] text-emerald-700 font-semibold">
            Peak hourly reading: {peakSolar.toFixed(2)} kWh
          </span>
        </div>

        <div className="glass-panel p-4 rounded-2xl border border-emerald-200 bg-emerald-50">
          <div className="flex items-center justify-between text-emerald-700 mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider">
              Solar Savings
            </span>
            <TrendingUp className="w-4 h-4" />
          </div>
          <div className="text-2xl font-bold font-display text-slate-900">
            {loading ? '...' : `₹${formatCurrency(dailySavings)}`}
          </div>
          <span className="text-[11px] text-emerald-700 font-semibold">
            Estimated energy offset
          </span>
        </div>

        <div className="glass-panel p-4 rounded-2xl border border-teal-200 bg-teal-50">
          <div className="flex items-center justify-between text-teal-600 mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider">
              Solar Efficiency
            </span>
            <Sparkles className="w-4 h-4" />
          </div>
          <div className="text-2xl font-bold font-display text-slate-900">
            Not Available
          </div>
          <span className="text-[11px] text-teal-600 font-semibold">
            Requires capacity and irradiance data
          </span>
        </div>
      </div>

      {/* Demo anomaly banner */}
      <div className="glass-panel p-4 rounded-2xl border border-amber-200 bg-amber-50 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="p-2 rounded-xl bg-amber-50 text-amber-700">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              AI Anomaly Detection
              <Badge variant="warning">DEMO</Badge>
            </h4>
            <p className="text-xs text-amber-200">
              Demonstration alert. Anomaly detection is not yet connected to an ML model.
            </p>
          </div>
        </div>
      </div>

      {/* Charts and side panels */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        <div className="lg:col-span-2 glass-panel rounded-2xl p-6 border border-slate-200 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
            <div>
              <h3 className="text-base font-bold font-display text-slate-900">
                Power Telemetry & Energy Charts
              </h3>
              <p className="text-xs text-slate-500">
                Historical database readings · Latest valid date: {formattedDate}
              </p>
            </div>

            <div className="flex bg-slate-50 p-1 rounded-xl border border-slate-200">
              <button
                onClick={() => setActiveTab('hourly')}
                className={`px-3 py-1 rounded-lg text-xs font-semibold ${activeTab === 'hourly'
                  ? 'bg-teal-600 text-white'
                  : 'text-slate-500 hover:text-slate-900'
                  }`}
              >
                Hourly Profile
              </button>

              <button
                onClick={() => setActiveTab('solarVsGrid')}
                className={`px-3 py-1 rounded-lg text-xs font-semibold ${activeTab === 'solarVsGrid'
                  ? 'bg-teal-600 text-white'
                  : 'text-slate-500 hover:text-slate-900'
                  }`}
              >
                Solar vs Grid
              </button>

              <button
                onClick={() => setActiveTab('weekly')}
                className={`px-3 py-1 rounded-lg text-xs font-semibold ${activeTab === 'weekly'
                  ? 'bg-teal-600 text-white'
                  : 'text-slate-500 hover:text-slate-900'
                  }`}
              >
                Weekly Trend
              </button>
            </div>
          </div>

          <div className="h-72 w-full pt-2">
            {loading ? (
              <div className="h-full flex items-center justify-center text-sm text-slate-500">
                Loading historical readings...
              </div>
            ) : readings.length === 0 ? (
              <div className="h-full flex items-center justify-center text-sm text-slate-500">
                No chart data available.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                {activeTab === 'weekly' ? (
                  <BarChart data={weeklyData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="day" stroke="#64748b" fontSize={11} />
                    <YAxis stroke="#64748b" fontSize={11} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#ffffff',
                        borderColor: '#e2e8f0',
                        borderRadius: '8px'
                      }}
                    />
                    <Legend />
                    <Bar dataKey="grid" name="Grid Electricity (kWh)" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="solar" name="Solar Generation (kWh)" fill="#10b981" radius={[4, 4, 0, 0]} />
                  </BarChart>
                ) : activeTab === 'solarVsGrid' ? (
                  <BarChart data={hourlyData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="time" stroke="#64748b" fontSize={11} />
                    <YAxis stroke="#64748b" fontSize={11} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#ffffff',
                        borderColor: '#e2e8f0',
                        borderRadius: '8px'
                      }}
                    />
                    <Legend />
                    <Bar dataKey="gridUsage" name="Grid Electricity (kWh)" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="solarYield" name="Solar Generation (kWh)" fill="#10b981" radius={[4, 4, 0, 0]} />
                  </BarChart>
                ) : (
                  <AreaChart data={hourlyData}>
                    <defs>
                      <linearGradient id="gridGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.4} />
                        <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="solarGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.4} />
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="time" stroke="#64748b" fontSize={11} />
                    <YAxis stroke="#64748b" fontSize={11} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#ffffff',
                        borderColor: '#e2e8f0',
                        borderRadius: '8px'
                      }}
                    />
                    <Area type="monotone" dataKey="gridUsage" stroke="#f59e0b" fillOpacity={1} fill="url(#gridGrad)" name="Grid Usage (kWh)" />
                    <Area type="monotone" dataKey="solarYield" stroke="#10b981" fillOpacity={1} fill="url(#solarGrad)" name="Solar Yield (kWh)" />
                  </AreaChart>
                )}
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* AI Forecast */}
        <div className="space-y-6">
          <div className="glass-panel p-6 rounded-2xl border border-slate-200 space-y-4">
            <div className="flex items-center space-x-3 pb-3 border-b border-slate-200">
              <div className="p-2 rounded-xl bg-teal-50 text-teal-600">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-bold text-sm text-slate-900">AI Energy Forecast Model</h4>
                <p className="text-[11px] text-slate-500">
                  Demonstration data · ML model not connected
                </p>
              </div>
            </div>

            <div className="space-y-3 text-xs">
              <div className="glass-card p-3 rounded-xl border border-slate-200 flex justify-between items-center">
                <span className="text-slate-500">Tomorrow's Predicted Usage</span>
                <span className="font-bold font-mono text-teal-600 text-sm">1,310 kWh</span>
              </div>
              <div className="glass-card p-3 rounded-xl border border-slate-200 flex justify-between items-center">
                <span className="text-slate-500">Expected Monthly Bill</span>
                <span className="font-bold font-mono text-slate-900 text-sm">₹52,400</span>
              </div>
            </div>
          </div>

          {/* Weather demo */}
          <div className="glass-panel p-6 rounded-2xl border border-slate-200 space-y-4">
            <div className="flex items-center space-x-3 pb-3 border-b border-slate-200">
              <div className="p-2 rounded-xl bg-sky-50 text-sky-700">
                <CloudSun className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-bold text-sm text-slate-900">Solar Weather Telemetry</h4>
                <p className="text-[11px] text-slate-500">
                  Demonstration data · Weather API not connected
                </p>
              </div>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-500 flex items-center gap-1.5">
                  <Cloud className="w-3.5 h-3.5 text-slate-500" />
                  Example Weather:
                </span>
                <span className="font-semibold text-slate-900">Partly Cloudy (27°C)</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Example Solar Performance:</span>
                <Badge variant="success">Normal</Badge>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600">
                <span className="font-bold text-teal-600 block mb-1">
                  Example Recommendation:
                </span>
                "Monitor panel performance if cloud cover remains high."
              </div>
            </div>
          </div>

          {/* Dataset source */}
          <div className="p-3.5 rounded-xl bg-white border border-slate-200 flex items-center space-x-2.5 text-[11px] text-slate-500">
            <Database className="w-4 h-4 text-teal-600 shrink-0" />
            <span>
              <strong className="text-slate-800">Data Attribution:</strong>{' '}
              UCI Machine Learning Repository & Kaggle Energy Datasets.
              <span className="block mt-1">
                Latest valid reading: {latestValidTimestamp
                  ? new Date(latestValidTimestamp).toLocaleString()
                  : 'Not available'}
              </span>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
