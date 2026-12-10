import React, { useEffect, useState } from 'react';
import {
  Zap,
  Sun,
  AlertTriangle,
  CloudSun,
  Database,
  Sparkles,
  TrendingUp,
  Cloud,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Legend,
} from 'recharts';
import { Badge } from '../components/common/Badge';
import { DataDateSelector } from '../components/common/DataDateSelector';
import {
  ENERGY_TARIFF_INR,
  fetchEnergyForDate,
  type EnergyDaySummary,
} from '../lib/energyService';
import type { UserSession } from '../types';

interface EnergyViewProps {
  session?: UserSession;
  selectedDate: string;
  availableDates: string[];
  datesError?: string | null;
  onDateChange: (date: string) => void;
}

export const EnergyView: React.FC<EnergyViewProps> = ({
  session,
  selectedDate,
  availableDates,
  datesError = null,
  onDateChange,
}) => {
  const [activeTab, setActiveTab] = useState<'hourly' | 'weekly' | 'solarVsGrid'>('hourly');
  const [summary, setSummary] = useState<EnergyDaySummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastChecked, setLastChecked] = useState<string | null>(null);

  const activeTower =
    session?.towers.find((t) => t.code === session.selectedTower) || session?.towers[0];
  const buildingId = activeTower?.building_id || 'industrial3';
  const noTowerAssigned = !!session && session.towers.length === 0;

  useEffect(() => {
    let cancelled = false;

    const loadDay = async () => {
      if (noTowerAssigned || !selectedDate) {
        setLoading(false);
        setSummary(null);
        return;
      }

      setLoading(true);
      setError(null);
      try {
        const res = await fetchEnergyForDate(buildingId, selectedDate, !!session?.isLocalDemo);
        if (!cancelled) {
          setSummary(res);
          setLastChecked(new Date().toISOString());
        }
      } catch (err) {
        if (!cancelled) {
          setSummary(null);
          setError(err instanceof Error ? err.message : 'Unable to load historical database readings.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadDay();

    return () => {
      cancelled = true;
    };
  }, [buildingId, selectedDate, noTowerAssigned, session?.isLocalDemo]);

  if (noTowerAssigned) {
    return (
      <div className="glass-panel rounded-2xl p-10 border border-slate-200 text-center space-y-3">
        <Zap className="w-10 h-10 text-slate-400 mx-auto" />
        <h2 className="text-lg font-bold font-display text-slate-900">No Tower Assigned</h2>
        <p className="text-xs text-slate-500 max-w-md mx-auto">
          You do not have any tower assignments yet. Historical Electricity &amp; Solar records are scoped to assigned towers only.
        </p>
      </div>
    );
  }

  const hasEnergy = !!summary?.hasEnergyReadings;
  const hasSolar = !!summary?.hasSolarReadings;
  const hasValidReadings = !!summary && summary.hasNonzeroReadings;
  const dailyGrid = hasEnergy ? summary!.dailyGrid : 0;
  const dailySolar = hasSolar ? summary!.dailySolar : 0;
  const dailyCost = hasEnergy ? summary!.dailyCost : 0;
  const dailySavings = hasSolar ? summary!.dailySavings : 0;
  const peakSolar = hasSolar ? summary!.peakSolar : 0;
  const solarShareDisplay =
    hasSolar && dailyGrid + dailySolar > 0
      ? `${((dailySolar / (dailySolar + dailyGrid)) * 100).toFixed(1)}%`
      : 'No readings for this date';
  const hourlyData = summary?.hourlyReadings || [];
  const weeklyData = summary?.weeklyComparison || [];

  const formattedDate = selectedDate
    ? new Date(`${selectedDate}T00:00:00Z`).toLocaleDateString('en-IN', {
        timeZone: 'UTC',
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : 'Not selected';

  const formatCurrency = (value: number) =>
    value.toLocaleString('en-IN', { maximumFractionDigits: 2 });

  return (
    <div className="space-y-6">
      {/* Database status + Shared Data Date Selector */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-2 text-slate-500">
          <Database className="w-4 h-4 text-teal-600" />
          <span>
            Historical Dataset · {activeTower ? `${activeTower.name} (${activeTower.code}) · ` : ''}
            Building: {buildingId}
          </span>
          <Badge variant={error || datesError ? 'warning' : hasValidReadings ? 'success' : 'neutral'}>
            {loading
              ? 'Loading'
              : error || datesError
              ? 'Fetch Error'
              : hasValidReadings
              ? 'Historical Data Loaded'
              : 'No Nonzero Readings'}
          </Badge>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <DataDateSelector
            selectedDate={selectedDate}
            availableDates={availableDates}
            onDateChange={onDateChange}
            disabled={loading}
            error={datesError}
          />
          <span className="text-slate-500">
            Last checked: {lastChecked ? new Date(lastChecked).toLocaleTimeString() : 'Not available'}
          </span>
        </div>
      </div>

      {(datesError || error) && (
        <div className="p-4 rounded-xl border border-rose-200 bg-rose-50 text-xs text-rose-800">
          <strong>Database error:</strong> {datesError || error}
        </div>
      )}

      {!loading && !error && summary && !summary.hasNonzeroReadings && (
        <div className="p-4 rounded-xl border border-amber-200 bg-amber-50 text-xs text-amber-800 font-medium">
          No readings for this date ({formattedDate} UTC). {summary.hasRows ? `${summary.hourlyReadings.length} zero-value rows exist on this date.` : '0 rows found in this UTC day window.'}
        </div>
      )}

      {/* KPI cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="glass-panel p-4 rounded-2xl border border-amber-200 bg-amber-50">
          <div className="flex items-center justify-between text-amber-700 mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider">
              Historical Day Usage
            </span>
            <Zap className="w-4 h-4" />
          </div>
          <div className="text-2xl font-bold font-display text-slate-900">
            {loading ? '...' : hasEnergy ? `${dailyGrid.toFixed(2)} kWh` : 'No readings for this date'}
          </div>
          <span className="text-[11px] text-amber-700 font-semibold">
            {formattedDate} (UTC)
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
            {loading ? '...' : hasEnergy ? `₹${formatCurrency(dailyCost)}` : 'No readings for this date'}
          </div>
          <span className="text-[11px] text-slate-500">
            Estimated · ₹{ENERGY_TARIFF_INR}/kWh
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
            {loading ? '...' : hasSolar ? `${dailySolar.toFixed(2)} kWh` : 'No readings for this date'}
          </div>
          <span className="text-[11px] text-emerald-700 font-semibold">
            {hasSolar ? `Peak hourly: ${peakSolar.toFixed(2)} kWh` : 'No readings for this date'}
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
            {loading ? '...' : hasSolar ? `₹${formatCurrency(dailySavings)}` : 'No readings for this date'}
          </div>
          <span className="text-[11px] text-emerald-700 font-semibold">
            Estimated energy offset
          </span>
        </div>

        <div className="glass-panel p-4 rounded-2xl border border-teal-200 bg-teal-50">
          <div className="flex items-center justify-between text-teal-600 mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider">
              Solar Contribution
            </span>
            <Sparkles className="w-4 h-4" />
          </div>
          <div className="text-2xl font-bold font-display text-slate-900">
            {loading ? '...' : solarShareDisplay}
          </div>
          <span className="text-[11px] text-teal-700 font-semibold">
            Share of total electricity supplied by solar
          </span>
        </div>
      </div>

      {/* Demo anomaly banner */}
      <div className="glass-panel p-4 rounded-2xl border border-amber-200 bg-amber-50 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="p-2 rounded-xl bg-amber-100 text-amber-700">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              AI Anomaly Detection
              <Badge variant="warning">DEMO</Badge>
            </h4>
            <p className="text-xs text-amber-800">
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
                Historical Electricity &amp; Solar Charts
              </h3>
              <p className="text-xs text-slate-500">
                Historical database readings · Selected date: {formattedDate} (UTC)
              </p>
            </div>

            <div className="flex bg-slate-50 p-1 rounded-xl border border-slate-200">
              <button
                onClick={() => setActiveTab('hourly')}
                className={`px-3 py-1 rounded-lg text-xs font-semibold ${
                  activeTab === 'hourly'
                    ? 'bg-teal-600 text-white'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                Hourly Profile
              </button>

              <button
                onClick={() => setActiveTab('solarVsGrid')}
                className={`px-3 py-1 rounded-lg text-xs font-semibold ${
                  activeTab === 'solarVsGrid'
                    ? 'bg-teal-600 text-white'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                Solar vs Grid
              </button>

              <button
                onClick={() => setActiveTab('weekly')}
                className={`px-3 py-1 rounded-lg text-xs font-semibold ${
                  activeTab === 'weekly'
                    ? 'bg-teal-600 text-white'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                7-Day Window
              </button>
            </div>
          </div>

          <div className="h-72 w-full pt-2">
            {loading ? (
              <div className="h-full flex items-center justify-center text-sm text-slate-500">
                Loading historical readings...
              </div>
            ) : activeTab !== 'weekly' && !hasValidReadings ? (
              <div className="h-full flex items-center justify-center text-sm text-slate-500">
                No readings for this date ({formattedDate} UTC).
              </div>
            ) : activeTab === 'weekly' && weeklyData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-sm text-slate-500">
                No readings in this 7-day UTC window.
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
                        borderRadius: '8px',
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
                        borderRadius: '8px',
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
                        borderRadius: '8px',
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="gridUsage"
                      stroke="#f59e0b"
                      fillOpacity={1}
                      fill="url(#gridGrad)"
                      name="Grid Usage (kWh)"
                    />
                    <Area
                      type="monotone"
                      dataKey="solarYield"
                      stroke="#10b981"
                      fillOpacity={1}
                      fill="url(#solarGrad)"
                      name="Solar Yield (kWh)"
                    />
                  </AreaChart>
                )}
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Side Info Panels */}
        <div className="space-y-6">
          <div className="glass-panel p-6 rounded-2xl border border-slate-200 space-y-4">
            <div className="flex items-center space-x-3 pb-3 border-b border-slate-200">
              <div className="p-2 rounded-xl bg-teal-50 text-teal-600">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-bold text-sm text-slate-900">Selected Date Summary</h4>
                <p className="text-[11px] text-slate-500">
                  {formattedDate} (UTC) · {hourlyData.length} hourly intervals
                </p>
              </div>
            </div>

            <div className="space-y-3 text-xs">
              <div className="glass-card p-3 rounded-xl border border-slate-200 flex justify-between items-center">
                <span className="text-slate-500">Net Grid Import</span>
                <span className="font-bold font-mono text-teal-600 text-sm">
                  {hasEnergy ? `${dailyGrid.toFixed(2)} kWh` : 'No readings for this date'}
                </span>
              </div>
              <div className="glass-card p-3 rounded-xl border border-slate-200 flex justify-between items-center">
                <span className="text-slate-500">Solar Offset Share</span>
                <span className="font-bold font-mono text-slate-900 text-sm">
                  {loading ? '...' : solarShareDisplay}
                </span>
              </div>
            </div>
          </div>

          <div className="glass-panel p-6 rounded-2xl border border-slate-200 space-y-4">
            <div className="flex items-center space-x-3 pb-3 border-b border-slate-200">
              <div className="p-2 rounded-xl bg-sky-50 text-sky-700">
                <CloudSun className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-bold text-sm text-slate-900">Solar Weather Context</h4>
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
                <span className="text-slate-500">Dataset Scope:</span>
                <Badge variant="info">Historical Archive</Badge>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
