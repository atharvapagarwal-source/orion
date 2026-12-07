
import React, { useEffect, useState } from 'react';
import {
  Zap,
  Sun,
  AlertTriangle,
  Users,
  Car,
  MessageSquareWarning,
  Trash2,
  Activity,
  Sparkles,
  ArrowRight,
  Clock,
  ChevronRight,
  ShieldCheck,
  Building2,
  Lock
} from 'lucide-react';

import { KPICard } from '../components/common/KPICard';
import { Badge } from '../components/common/Badge';
import { Modal } from '../components/common/Modal';
import { mockAIInsights, mockTowers } from '../data/mockData';
import { supabase } from '../lib/supabase';
import type { AIInsight, UserSession } from '../types';

interface DashboardViewProps {
  onNavigate: (view: string) => void;
  session: UserSession;
  onSelectTower: (towerId: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  onNavigate,
  session,
  onSelectTower,
}) => {
  const accessibleTowers = mockTowers.filter((t) => session.allowedTowers.includes(t.id));
  const activeTower =
    accessibleTowers.find((t) => t.id === session.selectedTower) || accessibleTowers[0];
  const [selectedInsight, setSelectedInsight] = useState<AIInsight | null>(null);

  // Supabase energy data
  const [energyData, setEnergyData] = useState({
    electricity: null as number | null,
    solar: null as number | null,
    date: '',
    loading: true,
    error: false,
  });

  // Fetch energy readings from Supabase
  useEffect(() => {
    let active = true;

    const loadEnergyData = async () => {
      try {
        // Find the latest valid electricity reading
        const { data: latest, error: latestError } = await supabase
          .from('energy_readings')
          .select('timestamp_utc')
          .eq('building_id', 'industrial3')
          .gt('grid_import_interval_kwh', 0)
          .order('timestamp_utc', { ascending: false })
          .limit(1)
          .maybeSingle();

        if (latestError) throw latestError;

        if (!latest) {
          if (active) {
            setEnergyData({
              electricity: null,
              solar: null,
              date: '',
              loading: false,
              error: false,
            });
          }
          return;
        }

        // Determine the latest valid reading date
        const date = latest.timestamp_utc.slice(0, 10);

        const nextDate = new Date(`${date}T00:00:00Z`);
        nextDate.setUTCDate(nextDate.getUTCDate() + 1);

        const endDate = nextDate.toISOString();

        // Fetch all readings for that day
        const [energyResult, solarResult] = await Promise.all([
          supabase
            .from('energy_readings')
            .select('grid_import_interval_kwh')
            .eq('building_id', 'industrial3')
            .gte('timestamp_utc', `${date}T00:00:00Z`)
            .lt('timestamp_utc', endDate),

          supabase
            .from('solar_readings')
            .select('pv_roof_interval_kwh, pv_facade_interval_kwh')
            .eq('building_id', 'industrial3')
            .gte('timestamp_utc', `${date}T00:00:00Z`)
            .lt('timestamp_utc', endDate),
        ]);

        if (energyResult.error) throw energyResult.error;
        if (solarResult.error) throw solarResult.error;

        // Calculate total daily grid consumption
        const electricity = (energyResult.data ?? []).reduce(
          (total, row) =>
            total + Math.max(
              0,
              Number(row.grid_import_interval_kwh) || 0
            ),
          0
        );

        // Calculate total daily solar generation
        const solar = (solarResult.data ?? []).reduce(
          (total, row) =>
            total +
            Math.max(0, Number(row.pv_roof_interval_kwh) || 0) +
            Math.max(0, Number(row.pv_facade_interval_kwh) || 0),
          0
        );

        if (active) {
          setEnergyData({
            electricity,
            solar,
            date,
            loading: false,
            error: false,
          });
        }
      } catch (error) {
        console.error('Dashboard energy data error:', error);

        if (active) {
          setEnergyData((previous) => ({
            ...previous,
            loading: false,
            error: true,
          }));
        }
      }
    };

    loadEnergyData();

    // Refresh readings every 30 seconds
    const refresh = window.setInterval(loadEnergyData, 30000);

    return () => {
      active = false;
      window.clearInterval(refresh);
    };
  }, []);

  // Format energy readings
  const formatKwh = (value: number | null) => {
    if (value === null) return 'No data';

    return `${value.toLocaleString('en-IN', {
      maximumFractionDigits: 2,
    })} kWh`;
  };

  const tariff = 7.88;

  const electricityValue = energyData.loading
    ? 'Loading...'
    : energyData.error
      ? 'Unavailable'
      : formatKwh(energyData.electricity);

  const solarValue = energyData.loading
    ? 'Loading...'
    : energyData.error
      ? 'Unavailable'
      : formatKwh(energyData.solar);

  const solarSavings =
    energyData.solar === null
      ? 'Savings unavailable'
      : `₹${(energyData.solar * tariff).toLocaleString('en-IN', {
        maximumFractionDigits: 2,
      })} estimated savings`;

  // Dashboard KPI cards
  const kpis = [
    {
      title: 'Electricity Usage',
      value: electricityValue,
      subtext: energyData.date
        ? `Historical data · ${energyData.date}`
        : 'Supabase database readings',
      change: energyData.error ? 'Error' : 'Database',
      changeType: 'neutral' as const,
      icon: Zap,
      iconColor: 'text-amber-700',
      accentColor: 'border-amber-200 bg-amber-50',
      targetView: 'energy',
    },
    {
      title: 'Solar Generation',
      value: solarValue,
      subtext: solarSavings,
      change: energyData.error ? 'Error' : 'Database',
      changeType: 'positive' as const,
      icon: Sun,
      iconColor: 'text-emerald-700',
      accentColor: 'border-emerald-200 bg-emerald-50',
      targetView: 'energy',
    },
    {
      title: 'Emergency Alerts',
      value: '02 Alerts',
      subtext: '1 requires attention',
      change: 'Active',
      changeType: 'negative' as const,
      icon: AlertTriangle,
      iconColor: 'text-rose-700',
      accentColor: 'border-rose-200 bg-rose-50',
      targetView: 'emergency',
    },
    {
      title: 'Workers Present',
      value: '27 / 32',
      subtext: '84% attendance rate',
      change: 'Normal',
      changeType: 'positive' as const,
      icon: Users,
      iconColor: 'text-teal-600',
      accentColor: 'border-teal-200 bg-teal-50',
      targetView: 'attendance',
    },
    {
      title: 'Smart Parking',
      value: '72 / 100',
      subtext: '28 slots available',
      change: '72% Full',
      changeType: 'neutral' as const,
      icon: Car,
      iconColor: 'text-sky-700',
      accentColor: 'border-sky-200 bg-sky-50',
      targetView: 'parking',
    },
    {
      title: 'Complaints',
      value: '18 Pending',
      subtext: '15 resolved today',
      change: '3 Overdue',
      changeType: 'negative' as const,
      icon: MessageSquareWarning,
      iconColor: 'text-indigo-700',
      accentColor: 'border-indigo-200 bg-indigo-50',
      targetView: 'complaints',
    },
    {
      title: 'Waste Status',
      value: '72% Capacity',
      subtext: 'Status: Normal',
      change: '420 kg total',
      changeType: 'neutral' as const,
      icon: Trash2,
      iconColor: 'text-indigo-400',
      accentColor: 'border-indigo-500/20 bg-indigo-950/10',
      targetView: 'waste',
    },
    {
      title: 'Maintenance',
      value: '3 Equipment Alerts',
      subtext: 'AC Unit high risk',
      change: '1 Action Required',
      changeType: 'negative' as const,
      icon: Activity,
      iconColor: 'text-rose-700',
      accentColor: 'border-rose-200 bg-rose-50',
      targetView: 'maintenance',
    },
  ];

  return (
    <div className="space-y-6">

      {/* Top Banner & Building Health Score Dial */}
      <div className="glass-panel rounded-2xl p-6 border border-slate-200 relative overflow-hidden">

        <div className="absolute top-0 right-0 w-80 h-80 bg-teal-50 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">

          <div className="space-y-2">
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-teal-50 border border-teal-200 text-teal-600 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>AI Digital Twin Live Operational Telemetry</span>
            </div>

            <h1 className="text-2xl lg:text-3xl font-bold font-display text-slate-900">
              {activeTower ? `${activeTower.name} — Control Matrix` : 'ORION Building Control Matrix'}
            </h1>

            <p className="text-xs lg:text-sm text-slate-500 max-w-2xl">
              {session.role === 'Administrator'
                ? `Owner Portfolio View: Full access across all ${accessibleTowers.length} towers (${session.allowedTowers.join(', ')}).`
                : session.role === 'Facility Manager'
                ? `Cluster ${session.assignedCluster} Operations: Managing towers ${session.allowedTowers.join(', ')}.`
                : session.role === 'Security'
                ? `Security Desk Scope: Locked to Tower ${session.selectedTower} surveillance & gate telemetry.`
                : `Resident Scope: Tower ${session.selectedTower} · Unit ${session.unitNumber}.`}
            </p>
          </div>

          {/* Building Health Dial */}
          <div className="flex items-center space-x-5 bg-white border border-slate-200 p-4 rounded-xl shadow-lg shrink-0">

            <div className="relative w-20 h-20 flex items-center justify-center">
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                <path
                  className="text-slate-200"
                  strokeWidth="3.5"
                  stroke="currentColor"
                  fill="none"
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                />
                <path
                  className="text-teal-600 transition-all duration-1000 ease-out"
                  strokeDasharray={`${activeTower?.healthScore ?? 92}, 100`}
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  stroke="currentColor"
                  fill="none"
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                />
              </svg>

              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-xl font-bold font-display text-slate-900">{activeTower?.healthScore ?? 92}</span>
                <span className="text-[9px] text-slate-500 font-mono">/ 100</span>
              </div>
            </div>

            <div>
              <p className="text-xs text-slate-500 uppercase tracking-wider font-semibold">
                Tower Health Score
              </p>

              <div className="flex items-center space-x-2 mt-1">
                <Badge variant="success" size="md">
                  Status: {activeTower?.status ?? 'Excellent'}
                </Badge>
                <ShieldCheck className="w-4 h-4 text-emerald-700" />
              </div>

              <p className="text-[11px] text-slate-500 mt-1">
                Nominal performance across {activeTower?.floorsCount ?? 5} floors
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Role-Scoped Tower Portfolio Strip */}
      <div className="glass-panel rounded-2xl p-5 border border-slate-200 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center space-x-2">
            <Building2 className="w-4 h-4 text-teal-600" />
            <h3 className="text-sm font-bold font-display text-slate-900">
              {session.role === 'Administrator'
                ? 'All Towers Portfolio (Owner Access)'
                : session.role === 'Facility Manager'
                ? `Cluster ${session.assignedCluster} Assigned Towers`
                : 'Your Assigned Tower Scope'}
            </h3>
          </div>
          <span className="text-[11px] font-mono text-slate-500 flex items-center gap-1">
            {accessibleTowers.length === 1 && <Lock className="w-3 h-3 text-amber-600" />}
            {accessibleTowers.length} {accessibleTowers.length === 1 ? 'Tower Accessible' : 'Towers Accessible'}
          </span>
        </div>

        <div className={`grid grid-cols-1 sm:grid-cols-2 ${accessibleTowers.length >= 3 ? 'lg:grid-cols-3 xl:grid-cols-5' : ''} gap-3`}>
          {accessibleTowers.map((tower) => {
            const isSelected = tower.id === activeTower?.id;
            return (
              <button
                key={tower.id}
                type="button"
                onClick={() => onSelectTower(tower.id)}
                className={`text-left p-3.5 rounded-xl border transition-all ${
                  isSelected
                    ? 'bg-teal-50/80 border-teal-400 shadow-sm'
                    : 'bg-white border-slate-200 hover:border-teal-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold font-mono text-teal-700">
                    {tower.id} · Cluster {tower.cluster}
                  </span>
                  <Badge variant={tower.activeAlerts > 1 ? 'warning' : 'success'}>
                    {tower.healthScore}%
                  </Badge>
                </div>
                <p className="text-sm font-bold text-slate-900 mt-1">{tower.name}</p>
                <div className="flex items-center justify-between text-[11px] text-slate-500 mt-2">
                  <span>{tower.energyKwh} kWh</span>
                  <span>{tower.occupancy} people</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 8 KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((kpi, index) => (
          <KPICard
            key={index}
            title={kpi.title}
            value={kpi.value}
            subtext={kpi.subtext}
            change={kpi.change}
            changeType={kpi.changeType}
            icon={kpi.icon}
            iconColor={kpi.iconColor}
            accentColor={kpi.accentColor}
            onClick={() => onNavigate(kpi.targetView)}
          />
        ))}
      </div>

      {/* AI INSIGHTS SECTION */}
      <div className="glass-panel rounded-2xl p-6 border border-slate-200">

        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center space-x-3">

            <div className="p-2.5 rounded-xl bg-teal-50 border border-teal-200 text-teal-600">
              <Sparkles className="w-5 h-5" />
            </div>

            <div>
              <h3 className="text-lg font-bold font-display text-slate-900">
                AI Building Insights
              </h3>
              <p className="text-xs text-slate-500">
                Automated neural pattern analysis & anomaly detection
              </p>
            </div>
          </div>

          <span className="text-xs text-teal-600 font-mono bg-teal-50 px-2.5 py-1 rounded-lg border border-teal-200">
            5 Active Recommendations
          </span>
        </div>

        <div className="space-y-3">
          {mockAIInsights.map((insight) => (
            <div
              key={insight.id}
              className="glass-card rounded-xl p-4 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-slate-200 transition-all"
            >
              <div className="flex items-start space-x-3">

                <div className="mt-0.5">
                  {insight.severity === 'warning' && (
                    <span className="flex h-3 w-3 relative">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
                      <span className="relative inline-flex rounded-full h-3 w-3 bg-amber-500" />
                    </span>
                  )}

                  {insight.severity === 'success' && (
                    <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500" />
                  )}
                </div>

                <div>
                  <h4 className="text-xs sm:text-sm font-semibold text-slate-900 leading-snug">
                    {insight.message}
                  </h4>

                  <div className="flex flex-wrap items-center gap-3 mt-1.5 text-[11px] text-slate-500">
                    <span className="flex items-center gap-1 font-mono text-slate-500">
                      <Clock className="w-3 h-3" />
                      {insight.timestamp}
                    </span>

                    <span className="text-slate-600">•</span>

                    <Badge variant={insight.severity === 'warning' ? 'warning' : 'success'}>
                      Module: {insight.module}
                    </Badge>
                  </div>
                </div>
              </div>

              <button
                onClick={() => setSelectedInsight(insight)}
                className="self-start sm:self-center px-3.5 py-1.5 rounded-lg bg-slate-100 hover:bg-teal-50 border border-slate-200 hover:border-teal-200 text-teal-700 text-xs font-semibold flex items-center space-x-1.5 transition-colors shrink-0"
              >
                <span>View Details</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Quick Access to Digital Twin 3D View */}
      <div className="glass-panel rounded-2xl p-6 border border-slate-200 bg-gradient-to-r from-white via-white to-teal-50/70 flex flex-col md:flex-row md:items-center justify-between gap-4">

        <div>
          <h3 className="text-base font-bold font-display text-slate-900">
            Interactive 3D Digital Twin Viewer
          </h3>

          <p className="text-xs text-slate-500 mt-1">
            Explore 5-floor building 3D mesh, temperature distribution, CCTV camera placements, and equipment health.
          </p>
        </div>

        <button
          onClick={() => onNavigate('digital-twin')}
          className="px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs shadow-lg shadow-teal-600/20 flex items-center space-x-2 transition-all self-start md:self-auto shrink-0"
        >
          <span>Launch 3D Building Twin</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* Insight Details Modal */}
      <Modal
        isOpen={!!selectedInsight}
        onClose={() => setSelectedInsight(null)}
        title={`AI Insight Details: ${selectedInsight?.module}`}
      >
        {selectedInsight && (
          <div className="space-y-4 text-xs">

            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between">
              <span className="text-slate-500 font-mono">
                Timestamp: {selectedInsight.timestamp}
              </span>

              <Badge variant={selectedInsight.severity === 'warning' ? 'warning' : 'success'}>
                {selectedInsight.severity.toUpperCase()}
              </Badge>
            </div>

            <div>
              <h4 className="font-bold text-sm text-slate-900">
                {selectedInsight.message}
              </h4>

              <p className="text-slate-600 mt-2 leading-relaxed bg-slate-100 p-4 rounded-xl border border-slate-200">
                {selectedInsight.details}
              </p>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                onClick={() => {
                  const target = selectedInsight.module.toLowerCase();

                  setSelectedInsight(null);

                  if (target.includes('energy') || target.includes('electricity')) {
                    onNavigate('energy');
                  } else if (target.includes('fire') || target.includes('emergency')) {
                    onNavigate('emergency');
                  } else if (target.includes('parking')) {
                    onNavigate('parking');
                  } else if (target.includes('complaint')) {
                    onNavigate('complaints');
                  }
                }}
                className="px-4 py-2 rounded-xl bg-teal-600 text-white font-bold text-xs hover:bg-teal-700"
              >
                Go to Module Page
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
