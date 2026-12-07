import React from 'react';
import {
  Database,
  Server
} from 'lucide-react';
import { Badge } from '../components/common/Badge';

export const SettingsView: React.FC = () => {
  const dataSources = [
    {
      module: 'CCTV Computer Vision',
      dataset: 'COCO Dataset / COCO-pretrained object detection',
      type: 'Historical training data + Simulated stream',
      description: 'Used for object detection models (Person, Car, Motorcycle, Truck, Bicycle).',
    },
    {
      module: 'Electricity & Solar',
      dataset: 'UCI Machine Learning Repository & Kaggle Energy Datasets',
      type: 'Historical training data',
      description: 'Provides hourly consumption profiles, solar yield curves, and peak load baselines.',
    },
    {
      module: 'Weather Telemetry',
      dataset: 'Open Weather API Integration',
      type: 'Real-time API data',
      description: 'Ambient temperature, humidity, cloud coverage, and irradiance metrics.',
    },
    {
      module: 'Workers Attendance',
      dataset: 'Biometric Access Sensor Simulator',
      type: 'System-generated records',
      description: 'Simulated gate turnstile entry and exit scans.',
    },
    {
      module: 'Smart Parking',
      dataset: 'Ultrasonic Sensor & ANPR Camera Feed',
      type: 'Real-time sensor data + Simulated',
      description: '100 parking deck slots occupation states and vehicle plate logs.',
    },
    {
      module: 'Complaints & Service Tickets',
      dataset: 'Engineering Project Ticket Corpus',
      type: 'User-generated data + NLP model',
      description: 'Category and priority auto-classification model training set.',
    },
    {
      module: 'Waste Management',
      dataset: 'Public Waste Material Image Dataset',
      type: 'Historical training data',
      description: 'Image classification model for recyclable, organic, and general waste.',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="glass-panel p-6 rounded-2xl border border-slate-200 space-y-2">
        <div className="flex items-center space-x-3">
          <div className="p-2.5 rounded-xl bg-teal-50 text-teal-600 border border-teal-200">
            <Database className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl font-bold font-display text-slate-900">System Settings & Data Source Attributions</h2>
            <p className="text-xs text-slate-500">
              Clear distinction between training datasets, real-time API feeds, simulated telemetry, and user input.
            </p>
          </div>
        </div>
      </div>

      {/* Dataset Legend Pills */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="glass-card p-3 rounded-xl border border-teal-200 bg-teal-50 text-xs">
          <span className="font-mono text-teal-600 font-bold block mb-0.5">Real-time Sensor Data</span>
          <span className="text-[11px] text-slate-500">Live IoT telemetry streams</span>
        </div>
        <div className="glass-card p-3 rounded-xl border border-emerald-200 bg-emerald-50 text-xs">
          <span className="font-mono text-emerald-700 font-bold block mb-0.5">Historical Training</span>
          <span className="text-[11px] text-slate-500">Public ML benchmarks (UCI/COCO)</span>
        </div>
        <div className="glass-card p-3 rounded-xl border border-amber-200 bg-amber-50 text-xs">
          <span className="font-mono text-amber-700 font-bold block mb-0.5">Simulated Telemetry</span>
          <span className="text-[11px] text-slate-500">Prototype mathematical models</span>
        </div>
        <div className="glass-card p-3 rounded-xl border border-indigo-200 bg-indigo-50 text-xs">
          <span className="font-mono text-indigo-700 font-bold block mb-0.5">User-Generated</span>
          <span className="text-[11px] text-slate-500">Interactive user inputs & tickets</span>
        </div>
      </div>

      {/* Data Source Information Table */}
      <div className="glass-panel p-6 rounded-2xl border border-slate-200 space-y-4">
        <h3 className="text-base font-bold font-display text-slate-900 pb-3 border-b border-slate-200">
          Academic Dataset Citation Matrix
        </h3>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 font-mono text-[11px] uppercase tracking-wider">
              <tr>
                <th className="p-3 rounded-l-lg">Module</th>
                <th className="p-3">Source Dataset / API</th>
                <th className="p-3">Classification Type</th>
                <th className="p-3 rounded-r-lg">Application Scope</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {dataSources.map((ds, idx) => (
                <tr key={idx} className="hover:bg-slate-100 transition-colors">
                  <td className="p-3 font-semibold text-slate-900">{ds.module}</td>
                  <td className="p-3 font-mono text-teal-600 font-semibold">{ds.dataset}</td>
                  <td className="p-3">
                    <Badge variant="info">{ds.type}</Badge>
                  </td>
                  <td className="p-3 text-slate-600">{ds.description}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Database-Ready MongoDB Schema Preview */}
      <div className="glass-panel p-6 rounded-2xl border border-slate-200 space-y-4">
        <div className="flex items-center space-x-3 pb-3 border-b border-slate-200">
          <Server className="w-5 h-5 text-teal-600" />
          <div>
            <h3 className="text-base font-bold font-display text-slate-900">MongoDB & REST API Architecture Status</h3>
            <p className="text-xs text-slate-500">Database collections mapping & Python/FastAPI backend hooks</p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono">
          {[
            'users',
            'workers',
            'attendance',
            'cctv_events',
            'emergency_alerts',
            'emergency_equipment',
            'electricity',
            'solar',
            'weather',
            'parking',
            'complaints',
            'waste',
            'maintenance',
            'buildings',
            'floors',
          ].map((col) => (
            <div key={col} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 flex items-center space-x-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              <span className="text-slate-600">db.{col}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
