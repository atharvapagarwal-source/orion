import React from 'react';
import {
  Trash2,
  PieChart as PieIcon
} from 'lucide-react';
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer
} from 'recharts';
import { mockWasteBins } from '../data/mockData';
import { Badge } from '../components/common/Badge';

export const WasteView: React.FC = () => {
  const wasteComposition = [
    { name: 'Recyclable', value: 180, color: '#0d9488', share: '42.8%' },
    { name: 'Organic', value: 120, color: '#10b981', share: '28.5%' },
    { name: 'General', value: 80, color: '#f59e0b', share: '19.0%' },
    { name: 'Other', value: 40, color: '#8b5cf6', share: '9.5%' },
  ];

  return (
    <div className="space-y-6">
      {/* 5 Top Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="glass-panel p-4 rounded-2xl border border-slate-200">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Total Waste Today</span>
          <div className="text-2xl font-bold font-display text-slate-900 mt-1">420 kg</div>
          <span className="text-[11px] text-slate-500">Combined Collections</span>
        </div>

        <div className="glass-panel p-4 rounded-2xl border border-teal-200 bg-teal-50">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-teal-600">Recyclable</span>
          <div className="text-2xl font-bold font-display text-slate-900 mt-1">180 kg</div>
          <span className="text-[11px] text-teal-600 font-semibold">42.8% of total</span>
        </div>

        <div className="glass-panel p-4 rounded-2xl border border-emerald-200 bg-emerald-50">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700">Organic</span>
          <div className="text-2xl font-bold font-display text-slate-900 mt-1">120 kg</div>
          <span className="text-[11px] text-emerald-700 font-semibold">28.5% of total</span>
        </div>

        <div className="glass-panel p-4 rounded-2xl border border-amber-200 bg-amber-50">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-700">General Waste</span>
          <div className="text-2xl font-bold font-display text-slate-900 mt-1">80 kg</div>
          <span className="text-[11px] text-amber-700 font-semibold">19.0% of total</span>
        </div>

        <div className="glass-panel p-4 rounded-2xl border border-indigo-200 bg-indigo-50">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-indigo-700">Other / Hazmat</span>
          <div className="text-2xl font-bold font-display text-slate-900 mt-1">40 kg</div>
          <span className="text-[11px] text-indigo-700 font-semibold">9.5% of total</span>
        </div>
      </div>

      {/* Smart Bin Telemetry Cards */}
      <div className="glass-panel p-6 rounded-2xl border border-slate-200 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
          <div>
            <h3 className="text-base font-bold font-display text-slate-900 flex items-center gap-2">
              <Trash2 className="w-5 h-5 text-teal-600" />
              Ultrasonic Smart Bin Telemetry Meters
            </h3>
            <p className="text-xs text-slate-500">Real-time fill level sensors across building floors</p>
          </div>
          <span className="text-xs font-mono text-teal-600">1 Bin Overfill Warning</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {mockWasteBins.map((bin) => (
            <div
              key={bin.id}
              className={`glass-card p-5 rounded-xl border transition-all ${
                bin.fillPercentage > 85
                  ? 'border-rose-200 bg-rose-50'
                  : 'border-slate-200 hover:border-teal-200'
              }`}
            >
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h4 className="font-bold text-sm text-slate-900">{bin.binId}</h4>
                  <p className="text-xs text-slate-500">{bin.location}</p>
                </div>
                <Badge variant={bin.fillPercentage > 85 ? 'danger' : 'success'}>
                  {bin.fillPercentage > 85 ? 'FULL' : 'NORMAL'}
                </Badge>
              </div>

              {/* Meter Fill Bar */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-mono">
                  <span className="text-slate-500">Fill Level</span>
                  <span
                    className={`font-bold ${
                      bin.fillPercentage > 85 ? 'text-rose-700' : 'text-teal-600'
                    }`}
                  >
                    {bin.fillPercentage}% Full
                  </span>
                </div>
                <div className="w-full h-3 rounded-full bg-slate-50 overflow-hidden border border-slate-200 p-0.5">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      bin.fillPercentage > 85
                        ? 'bg-rose-500 shadow-sm shadow-rose-500/50'
                        : 'bg-teal-600'
                    }`}
                    style={{ width: `${bin.fillPercentage}%` }}
                  />
                </div>
              </div>

              <span className="block text-[10px] text-slate-500 font-mono mt-3">
                Last Emptied: {bin.lastEmptied}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Full-Width Balanced Waste Category Breakdown */}
      <div className="glass-panel p-6 rounded-2xl border border-slate-200 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-200">
          <div>
            <h3 className="text-base font-bold font-display text-slate-900">Daily Waste Category Share</h3>
            <p className="text-xs text-slate-500">Proportional breakdown of 420 kg total waste</p>
          </div>
          <PieIcon className="w-5 h-5 text-teal-600" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-center">
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={wasteComposition}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={90}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {wasteComposition.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e2e8f0', borderRadius: '8px' }}
                  formatter={(val: any) => [`${val} kg`, 'Weight']}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-mono">
            {wasteComposition.map((w) => (
              <div
                key={w.name}
                className="glass-card p-4 rounded-xl border border-slate-200 flex items-center justify-between"
              >
                <div className="flex items-center space-x-2.5">
                  <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: w.color }} />
                  <div>
                    <span className="font-bold text-slate-900 block">{w.name}</span>
                    <span className="text-[11px] text-slate-500">{w.share} of total</span>
                  </div>
                </div>
                <span className="font-bold text-sm text-slate-900">{w.value} kg</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
