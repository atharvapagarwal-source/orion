import React from 'react';
import {
  Flame,
  AlertTriangle,
  ShieldCheck,
  Calendar,
  Clock,
  Wrench,
  DollarSign
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts';
import { mockEmergencyAlerts, mockEmergencyEquipment, mockEmergencyCosts } from '../data/mockData';
import { Badge } from '../components/common/Badge';

export const EmergencyView: React.FC = () => {
  return (
    <div className="space-y-6">
      {/* Top Status Header */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Status Card */}
        <div className="glass-panel rounded-2xl p-5 border border-emerald-200 bg-emerald-50 flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-emerald-700 uppercase tracking-wider">
              Emergency Status
            </span>
            <div className="text-2xl font-bold font-display text-slate-900 mt-1 flex items-center gap-2">
              SAFE
              <ShieldCheck className="w-6 h-6 text-emerald-700" />
            </div>
            <p className="text-xs text-slate-500 mt-1">All active alarms under control</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700">
            <Flame className="w-7 h-7" />
          </div>
        </div>

        {/* Today's Alerts Count */}
        <div className="glass-panel rounded-2xl p-5 border border-amber-200 bg-amber-50 flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-amber-700 uppercase tracking-wider">
              Today's Alerts
            </span>
            <div className="text-2xl font-bold font-display text-slate-900 mt-1">
              02 Alerts
            </div>
            <p className="text-xs text-slate-500 mt-1">1 warning requiring review</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-700">
            <AlertTriangle className="w-7 h-7" />
          </div>
        </div>

        {/* Inspection Compliance */}
        <div className="glass-panel rounded-2xl p-5 border border-teal-200 bg-teal-50 flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-teal-600 uppercase tracking-wider">
              Inspection Readiness
            </span>
            <div className="text-2xl font-bold font-display text-slate-900 mt-1">
              87.5%
            </div>
            <p className="text-xs text-slate-500 mt-1">1 unit inspection overdue</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-teal-50 border border-teal-200 flex items-center justify-center text-teal-600">
            <Wrench className="w-7 h-7" />
          </div>
        </div>
      </div>

      {/* Emergency Alerts Feed & Maintenance Cost Chart Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Active Emergency Alert Cards */}
        <div className="glass-panel rounded-2xl p-6 border border-slate-200 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-200">
            <h3 className="text-base font-bold font-display text-slate-900 flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-amber-700" />
              Recent Emergency Sensors & Alarms
            </h3>
            <span className="text-xs font-mono text-slate-500">Live Log</span>
          </div>

          <div className="space-y-3">
            {mockEmergencyAlerts.map((alert) => (
              <div
                key={alert.id}
                className="glass-card p-4 rounded-xl border border-slate-200 flex items-center justify-between hover:border-slate-200"
              >
                <div>
                  <div className="flex items-center space-x-2">
                    <h4 className="font-bold text-sm text-slate-900">{alert.type}</h4>
                    <Badge variant={alert.severity === 'Warning' ? 'warning' : 'info'}>
                      {alert.severity}
                    </Badge>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">{alert.location}</p>
                  <span className="text-[10px] text-slate-500 font-mono mt-1 flex items-center gap-1">
                    <Clock className="w-3 h-3 text-slate-500" />
                    {alert.timestamp}
                  </span>
                </div>

                <Badge variant={alert.status === 'Active' ? 'warning' : 'success'}>
                  {alert.status}
                </Badge>
              </div>
            ))}
          </div>
        </div>

        {/* Monthly Maintenance Costs Chart */}
        <div className="glass-panel rounded-2xl p-6 border border-slate-200 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-200">
            <div>
              <h3 className="text-base font-bold font-display text-slate-900 flex items-center gap-2">
                <DollarSign className="w-5 h-5 text-emerald-700" />
                Monthly Safety Maintenance Cost (₹)
              </h3>
              <p className="text-xs text-slate-500">Emergency suppression & sensor audit budget</p>
            </div>
            <span className="text-xs font-mono text-teal-600">Total YTD: ₹46,900</span>
          </div>

          <div className="h-60 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={mockEmergencyCosts}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" stroke="#64748b" fontSize={11} />
                <YAxis stroke="#64748b" fontSize={11} tickFormatter={(v) => `₹${v}`} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e2e8f0', borderRadius: '8px' }}
                  formatter={(value: any) => [`₹${value.toLocaleString()}`, 'Cost']}
                />
                <Bar dataKey="cost" fill="#0d9488" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Emergency Equipment Table */}
      <div className="glass-panel rounded-2xl p-6 border border-slate-200 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-200">
          <div>
            <h3 className="text-base font-bold font-display text-slate-900">Emergency Equipment Inventory Matrix</h3>
            <p className="text-xs text-slate-500">Quarterly inspection schedule & physical audit tracking</p>
          </div>
          <button className="px-3 py-1.5 rounded-lg bg-teal-600 text-white font-bold text-xs hover:bg-teal-700">
            + Log Inspection
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 font-mono text-[11px] uppercase tracking-wider">
              <tr>
                <th className="p-3 rounded-l-lg">Equipment Name</th>
                <th className="p-3">Location</th>
                <th className="p-3">Status</th>
                <th className="p-3">Last Inspection</th>
                <th className="p-3 rounded-r-lg">Next Inspection</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {mockEmergencyEquipment.map((eq) => (
                <tr key={eq.id} className="hover:bg-slate-100 transition-colors">
                  <td className="p-3 font-semibold text-slate-900">{eq.name}</td>
                  <td className="p-3 text-slate-500">{eq.location}</td>
                  <td className="p-3">
                    <Badge
                      variant={
                        eq.status === 'Inspection Due'
                          ? 'warning'
                          : eq.status === 'Maintenance Required'
                          ? 'danger'
                          : 'success'
                      }
                    >
                      {eq.status}
                    </Badge>
                  </td>
                  <td className="p-3 text-slate-500 font-mono">{eq.lastInspection}</td>
                  <td className="p-3 font-mono text-teal-600 flex items-center space-x-1">
                    <Calendar className="w-3 h-3 text-slate-500" />
                    <span>{eq.nextInspection}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
