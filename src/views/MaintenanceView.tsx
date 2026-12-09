import React, { useEffect, useState } from 'react';
import {
  Activity,
  Wrench,
  Sparkles,
  Thermometer,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { mockMaintenanceEquipment } from '../data/mockData';
import { supabase } from '../lib/supabase';
import { isMissingSchemaError } from '../lib/auth';
import type { MaintenanceEquipment, MaintenanceEquipmentRecord, UserSession } from '../types';
import { Badge } from '../components/common/Badge';

interface MaintenanceViewProps {
  session?: UserSession;
}

function mapRecordToEquipment(r: MaintenanceEquipmentRecord): MaintenanceEquipment {
  return {
    id: r.id,
    name: r.name,
    health: r.health,
    status: r.status,
    predictedFailureDays: r.predicted_failure_days,
    lastMaintained: r.last_maintained,
    nextPredictedDate: r.next_predicted_date,
    reason: r.reason,
    vibrationLevel: r.vibration_level,
    temp: r.temp,
  };
}

export const MaintenanceView: React.FC<MaintenanceViewProps> = ({ session }) => {
  const activeTower =
    session?.towers.find((t) => t.code === session.selectedTower) || session?.towers[0];
  const noTowerAssigned = !!session && session.towers.length === 0;
  const canManage =
    !session || session.dbRole === 'admin' || session.dbRole === 'manager' || session.dbRole === 'security';

  const [equipment, setEquipment] = useState<MaintenanceEquipment[]>(
    session?.isLocalDemo ? mockMaintenanceEquipment : []
  );
  const [selectedEq, setSelectedEq] = useState<MaintenanceEquipment | null>(
    session?.isLocalDemo ? mockMaintenanceEquipment[1] : null
  );
  const [loading, setLoading] = useState<boolean>(!!session && !session.isLocalDemo);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadEquipment = async () => {
    if (!session || session.isLocalDemo) {
      setEquipment(mockMaintenanceEquipment);
      setSelectedEq((prev) => prev || mockMaintenanceEquipment[1]);
      setLoading(false);
      return;
    }

    if (!activeTower) {
      setEquipment([]);
      setSelectedEq(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    const { data, error } = await supabase
      .from('maintenance_equipment')
      .select('*')
      .eq('tower_id', activeTower.id)
      .order('name', { ascending: true });

    if (error) {
      if (isMissingSchemaError(error)) {
        setFeedback({
          type: 'error',
          text: 'Table "maintenance_equipment" is missing. Apply supabase/migrations/002_security_scope_and_equipment.sql in your Supabase SQL Editor.',
        });
      } else {
        setFeedback({ type: 'error', text: error.message });
      }
      setEquipment([]);
      setSelectedEq(null);
      setLoading(false);
      return;
    }

    const mapped = ((data || []) as MaintenanceEquipmentRecord[]).map(mapRecordToEquipment);
    setEquipment(mapped);
    setSelectedEq((prev) => mapped.find((m) => m.id === prev?.id) || mapped[0] || null);
    setLoading(false);
  };

  useEffect(() => {
    loadEquipment();
  }, [activeTower?.id, session?.isLocalDemo]);

  const handleUpdateEquipmentStatus = async (
    eq: MaintenanceEquipment,
    nextStatus: MaintenanceEquipment['status']
  ) => {
    setFeedback(null);
    if (session?.isLocalDemo) {
      setFeedback({
        type: 'error',
        text: 'DEMO MODE (Read-Only): Updating equipment status is disabled in public demo mode.',
      });
      return;
    }
    if (!canManage || !activeTower) return;

    const nextHealth =
      nextStatus === 'Normal' ? Math.max(eq.health, 90) : eq.health;

    const { error } = await supabase
      .from('maintenance_equipment')
      .update({
        status: nextStatus,
        health: nextHealth,
        last_maintained:
          nextStatus === 'Normal'
            ? new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
            : eq.lastMaintained,
        updated_at: new Date().toISOString(),
      })
      .eq('id', eq.id)
      .eq('tower_id', activeTower.id);

    if (error) {
      setFeedback({ type: 'error', text: error.message });
      return;
    }

    setFeedback({
      type: 'success',
      text: `Updated ${eq.name} (${activeTower.code}) status to "${nextStatus}".`,
    });
    await loadEquipment();
  };

  if (noTowerAssigned) {
    return (
      <div className="glass-panel rounded-2xl p-10 border border-slate-200 text-center space-y-3">
        <Activity className="w-10 h-10 text-slate-400 mx-auto" />
        <h2 className="text-lg font-bold font-display text-slate-900">No Tower Assigned</h2>
        <p className="text-xs text-slate-500 max-w-md mx-auto">
          Predictive Maintenance diagnostics are scoped to assigned towers only.
        </p>
      </div>
    );
  }

  const criticalCount = equipment.filter((e) => e.status === 'High Risk').length;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="glass-panel p-6 rounded-2xl border border-slate-200 bg-gradient-to-r from-white via-white to-teal-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <div className="p-3 rounded-xl bg-teal-50 text-teal-600 border border-teal-200">
            <Activity className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold font-display text-slate-900">
              AI Predictive Maintenance Diagnostics {activeTower ? `· ${activeTower.code}` : ''}
            </h2>
            <p className="text-xs text-slate-500">
              Machine learning failure forecasting based on 3-axis vibration sensors &amp; thermal imaging.
            </p>
          </div>
        </div>

        <span className="px-3.5 py-1.5 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 text-xs font-mono font-bold shrink-0">
          {criticalCount} Critical Action{criticalCount === 1 ? '' : 's'} Required
        </span>
      </div>

      {feedback && (
        <div
          className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {loading ? (
        <div className="glass-panel p-8 rounded-2xl border border-slate-200 text-center text-xs text-slate-500">
          Loading equipment diagnostics for {activeTower?.name}...
        </div>
      ) : equipment.length === 0 ? (
        <div className="glass-panel p-8 rounded-2xl border border-slate-200 text-center text-xs text-slate-500">
          No maintenance equipment records found for {activeTower?.name || 'this tower'}.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {equipment.map((eq) => (
            <div
              key={eq.id}
              onClick={() => setSelectedEq(eq)}
              className={`glass-panel p-5 rounded-2xl border transition-all cursor-pointer ${
                selectedEq?.id === eq.id
                  ? 'border-teal-300 shadow-lg shadow-teal-600/10'
                  : 'border-slate-200 hover:border-teal-200'
              }`}
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  {eq.name.split(' ')[0]} Telemetry
                </span>
                <Badge
                  variant={
                    eq.status === 'High Risk'
                      ? 'danger'
                      : eq.status === 'Maintenance Recommended'
                      ? 'warning'
                      : 'success'
                  }
                >
                  {eq.status}
                </Badge>
              </div>

              <h3 className="font-bold text-base text-slate-900 font-display mb-3">{eq.name}</h3>

              {/* Health Meter Bar */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-mono">
                  <span className="text-slate-500">Health Index</span>
                  <span
                    className={`font-bold ${
                      eq.health < 50
                        ? 'text-rose-700'
                        : eq.health < 75
                        ? 'text-amber-700'
                        : 'text-emerald-700'
                    }`}
                  >
                    {eq.health}%
                  </span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-slate-50 overflow-hidden border border-slate-200">
                  <div
                    className={`h-full rounded-full transition-all duration-700 ${
                      eq.health < 50
                        ? 'bg-rose-500'
                        : eq.health < 75
                        ? 'bg-amber-500'
                        : 'bg-emerald-500'
                    }`}
                    style={{ width: `${eq.health}%` }}
                  />
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500 font-mono">
                <span>Failure Window:</span>
                <span className="font-bold text-teal-600">Within {eq.predictedFailureDays} days</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* AI MAINTENANCE PREDICTION DIAGNOSTIC DETAIL PANEL */}
      {selectedEq && (
        <div className="glass-panel p-6 rounded-2xl border border-slate-200 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
            <div className="flex items-center space-x-3">
              <div className="p-2.5 rounded-xl bg-teal-50 text-teal-600 border border-teal-200">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] font-mono uppercase text-teal-600">Diagnostic Inspection</span>
                <h3 className="text-lg font-bold font-display text-slate-900">{selectedEq.name} Deep Diagnosis</h3>
              </div>
            </div>
            <Badge
              variant={
                selectedEq.status === 'High Risk'
                  ? 'danger'
                  : selectedEq.status === 'Maintenance Recommended'
                  ? 'warning'
                  : 'success'
              }
              size="md"
            >
              Status: {selectedEq.status}
            </Badge>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* AI Recommendation Summary */}
            <div className="lg:col-span-2 space-y-4">
              <div className="glass-card p-5 rounded-xl border border-teal-200 bg-teal-50 space-y-3">
                <h4 className="font-bold text-sm text-teal-700 flex items-center gap-2">
                  <Wrench className="w-4 h-4 text-teal-600" />
                  AI Maintenance Prediction &amp; Root Cause
                </h4>
                <p className="text-xs text-slate-800 leading-relaxed font-sans">
                  {selectedEq.reason}
                </p>
                <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-xs font-mono">
                  <span className="text-slate-500">Predicted Required Service Date:</span>
                  <span className="font-bold text-emerald-700">{selectedEq.nextPredictedDate}</span>
                </div>
              </div>

              {/* Sensor Parameters Breakdown */}
              <div className="grid grid-cols-2 gap-4 text-xs font-mono">
                <div className="glass-card p-4 rounded-xl border border-slate-200 space-y-1">
                  <div className="flex items-center space-x-2 text-amber-700 mb-1">
                    <Activity className="w-4 h-4" />
                    <span className="font-semibold">Vibration Spectrum</span>
                  </div>
                  <div className="text-lg font-bold text-slate-900">{selectedEq.vibrationLevel}</div>
                  <span className="text-[10px] text-slate-500">Threshold limit: 1.5 mm/s</span>
                </div>

                <div className="glass-card p-4 rounded-xl border border-slate-200 space-y-1">
                  <div className="flex items-center space-x-2 text-rose-700 mb-1">
                    <Thermometer className="w-4 h-4" />
                    <span className="font-semibold">Operating Temperature</span>
                  </div>
                  <div className="text-lg font-bold text-slate-900">{selectedEq.temp}</div>
                  <span className="text-[10px] text-slate-500">Thermal cutout limit: 55°C</span>
                </div>
              </div>
            </div>

            {/* Maintenance History & Actions */}
            <div className="glass-card p-5 rounded-xl border border-slate-200 space-y-3">
              <h4 className="font-bold text-xs uppercase tracking-wider text-slate-500">
                Maintenance History &amp; Actions
              </h4>
              <div className="space-y-3 text-xs">
                <div className="pb-2 border-b border-slate-200">
                  <span className="text-[10px] text-slate-500 font-mono">Last Overhaul:</span>
                  <p className="font-semibold text-slate-800 mt-0.5">{selectedEq.lastMaintained}</p>
                  <span className="text-[10px] text-emerald-700">Verified by Facility Engineering</span>
                </div>

                <div className="pb-2 border-b border-slate-200">
                  <span className="text-[10px] text-slate-500 font-mono">Update Equipment Status:</span>
                  <div className="grid grid-cols-1 gap-1.5 mt-2">
                    <button
                      type="button"
                      onClick={() => handleUpdateEquipmentStatus(selectedEq, 'Maintenance Recommended')}
                      className="w-full py-2 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-800 font-bold text-xs transition-colors"
                    >
                      Flag Maintenance Recommended
                    </button>
                    <button
                      type="button"
                      onClick={() => handleUpdateEquipmentStatus(selectedEq, 'Normal')}
                      className="w-full py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs transition-colors"
                    >
                      Mark Inspection Complete (Normal)
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
