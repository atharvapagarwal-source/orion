import React, { useEffect, useState } from 'react';
import {
  Building2,
  Crown,
  Layers,
  Plus,
  ShieldCheck,
  UserPlus,
  Zap,
  ArrowRight,
  AlertCircle,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { fetchEnergyForDate, type EnergyDaySummary } from '../../lib/energyService';
import { DEMO_PROFILES, DEMO_WINGS } from '../../lib/demoAuth';
import { Badge } from '../../components/common/Badge';
import { KPICard } from '../../components/common/KPICard';
import { DataDateSelector } from '../../components/common/DataDateSelector';
import type {
  DbRole,
  TowerRecord,
  UserProfile,
  UserSession,
  WingRecord,
} from '../../types';

interface AdminDashboardProps {
  session: UserSession;
  onSelectTower: (towerCode: string) => void;
  onNavigate: (view: string) => void;
  onRefreshSession: () => Promise<void>;
  selectedDate: string;
  availableDates: string[];
  datesError?: string | null;
  onDateChange: (date: string) => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  session,
  onSelectTower,
  onNavigate,
  onRefreshSession,
  selectedDate,
  availableDates,
  datesError = null,
  onDateChange,
}) => {
  const [wings, setWings] = useState<WingRecord[]>([]);
  const [profiles, setProfiles] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [energySummary, setEnergySummary] = useState<EnergyDaySummary | null>(null);
  const [actionMsg, setActionMsg] = useState<string | null>(null);
  const [actionErr, setActionErr] = useState<string | null>(null);

  // Add Tower Form
  const [newTowerCode, setNewTowerCode] = useState('');
  const [newTowerName, setNewTowerName] = useState('');
  const [newTowerCluster, setNewTowerCluster] = useState('A');

  // Assign User Form
  const [assignUserId, setAssignUserId] = useState('');
  const [assignRole, setAssignRole] = useState<DbRole>('manager');
  const [assignTowerId, setAssignTowerId] = useState(session.towers[0]?.id || '');
  const [assignWingId, setAssignWingId] = useState('');
  const [assignUnit, setAssignUnit] = useState('');

  const loadAdminData = async () => {
    setLoading(true);
    if (session.isLocalDemo) {
      setWings(DEMO_WINGS);
      setProfiles(DEMO_PROFILES);
      if (!assignUserId && DEMO_PROFILES.length > 0) setAssignUserId(DEMO_PROFILES[0].id);
      setLoading(false);
      return;
    }

    const [wingsRes, profilesRes] = await Promise.all([
      supabase.from('wings').select('id, tower_id, code, name').order('code'),
      supabase.from('profiles').select('id, email, full_name, role').order('email'),
    ]);

    if (!wingsRes.error && wingsRes.data) setWings(wingsRes.data as WingRecord[]);
    if (!profilesRes.error && profilesRes.data) {
      const list = profilesRes.data as UserProfile[];
      setProfiles(list);
      if (!assignUserId && list.length > 0) setAssignUserId(list[0].id);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadAdminData();
  }, []);

  useEffect(() => {
    let cancelled = false;
    const activeTower =
      session.towers.find((t) => t.code === session.selectedTower) || session.towers[0];
    if (!activeTower || !selectedDate) {
      setEnergySummary(null);
      return;
    }
    fetchEnergyForDate(activeTower.building_id, selectedDate, !!session.isLocalDemo)
      .then((res) => {
        if (!cancelled) setEnergySummary(res);
      })
      .catch(() => {
        if (!cancelled) setEnergySummary(null);
      });
    return () => {
      cancelled = true;
    };
  }, [session.selectedTower, session.isLocalDemo, selectedDate]);

  const handleCreateTower = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionMsg(null);
    setActionErr(null);

    if (session.isLocalDemo) {
      setActionErr('DEMO MODE (Read-Only): Creating towers is disabled in public demo mode.');
      return;
    }

    const code = newTowerCode.trim().toUpperCase();
    const name = newTowerName.trim() || `ORION Tower ${code}`;
    if (!code) return;

    const { error } = await supabase.from('towers').insert({
      code,
      name,
      cluster: newTowerCluster.trim().toUpperCase() || 'A',
      building_id: 'industrial3',
    });

    if (error) {
      setActionErr(error.message);
      return;
    }

    setNewTowerCode('');
    setNewTowerName('');
    setActionMsg(`Tower ${code} created.`);
    await onRefreshSession();
    await loadAdminData();
  };

  const handleAssignUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionMsg(null);
    setActionErr(null);
    if (session.isLocalDemo) {
      setActionErr('DEMO MODE (Read-Only): Assigning roles/towers is disabled in public demo mode.');
      return;
    }
    if (!assignUserId || !assignTowerId) return;

    const { error: roleErr } = await supabase
      .from('profiles')
      .update({ role: assignRole })
      .eq('id', assignUserId);

    if (roleErr) {
      setActionErr(roleErr.message);
      return;
    }

    const { error: assignErr } = await supabase.from('user_assignments').insert({
      user_id: assignUserId,
      tower_id: assignTowerId,
      wing_id: assignWingId || null,
      unit_number: assignUnit.trim() || null,
    });

    if (assignErr) {
      setActionErr(assignErr.message);
      return;
    }

    setAssignUnit('');
    setActionMsg(`Updated user role to "${assignRole}" and added tower assignment.`);
    await loadAdminData();
  };

  const towerWings = wings.filter((w) => w.tower_id === assignTowerId);
  const avgHealth =
    session.towers.length > 0
      ? Math.round(
          session.towers.reduce((acc, t) => acc + t.health_score, 0) / session.towers.length
        )
      : 0;

  return (
    <div className="space-y-6">
      {/* Top Admin Hero */}
      <div className="glass-panel rounded-2xl p-6 border border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-teal-50 border border-teal-200 text-teal-700 text-xs font-semibold">
            <Crown className="w-3.5 h-3.5" />
            <span>Administrator Portfolio Command (/admin)</span>
          </div>
          <h1 className="text-2xl font-bold font-display text-slate-900">
            Building-Wide Overview & Access Control
          </h1>
          <p className="text-xs text-slate-500">
            Signed in as <strong className="text-slate-800">{session.email}</strong>. Full visibility across all{' '}
            {session.towers.length} configured towers.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <DataDateSelector
            selectedDate={selectedDate}
            availableDates={availableDates}
            onDateChange={onDateChange}
            error={datesError}
          />
          <button
            onClick={() => onNavigate('digital-twin')}
            className="px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs flex items-center space-x-2 self-start lg:self-auto"
          >
            <span>Open 3D Digital Twin</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Portfolio KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard
          title="Configured Towers"
          value={session.towers.length}
          subtext="Database-backed towers"
          icon={Building2}
          onClick={() => onNavigate('digital-twin')}
        />
        <KPICard
          title="Total Wings"
          value={wings.length}
          subtext="Across all towers"
          icon={Layers}
          iconColor="text-indigo-600"
        />
        <KPICard
          title="Portfolio Health"
          value={`${avgHealth}%`}
          subtext="Average tower score"
          icon={ShieldCheck}
          iconColor="text-emerald-600"
        />
        <KPICard
          title="Historical Electricity"
          value={
            energySummary?.hasEnergyReadings
              ? `${energySummary.dailyGrid.toFixed(1)} kWh`
              : 'No readings for this date'
          }
          subtext={`Solar: ${
            energySummary?.hasSolarReadings ? `${energySummary.dailySolar.toFixed(1)} kWh` : 'No readings for this date'
          } · ${selectedDate || 'UTC'}`}
          icon={Zap}
          iconColor="text-amber-600"
          onClick={() => onNavigate('energy')}
        />
      </div>

      {/* Tower-Level Summaries */}
      <div className="glass-panel rounded-2xl p-6 border border-slate-200 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold font-display text-slate-900">
            All Towers Summary
          </h3>
          <button
            onClick={() => onNavigate('energy')}
            className="text-xs font-semibold text-teal-700 hover:underline flex items-center gap-1"
          >
            <Zap className="w-3.5 h-3.5" />
            <span>View Energy Telemetry</span>
          </button>
        </div>

        {session.towers.length === 0 ? (
          <div className="p-6 rounded-xl bg-slate-50 border border-slate-200 text-center text-xs text-slate-500">
            No towers configured in the database yet. Add your first tower below or run <code>supabase/seed.sql</code>.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {session.towers.map((tower: TowerRecord) => {
              const isSelected = tower.code === session.selectedTower;
              const wingCount = wings.filter((w) => w.tower_id === tower.id).length;
              return (
                <button
                  key={tower.id}
                  type="button"
                  onClick={() => onSelectTower(tower.code)}
                  className={`text-left p-4 rounded-xl border transition-all ${
                    isSelected
                      ? 'bg-teal-50/70 border-teal-400 shadow-sm'
                      : 'bg-white border-slate-200 hover:border-teal-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono font-bold text-teal-700">
                      {tower.code} · Cluster {tower.cluster}
                    </span>
                    <Badge variant={tower.health_score >= 90 ? 'success' : 'warning'}>
                      {tower.health_score}%
                    </Badge>
                  </div>
                  <p className="text-sm font-bold text-slate-900 mt-1.5">{tower.name}</p>
                  <p className="text-[11px] text-slate-500 mt-1">
                    {tower.floors_count} Floors · {wingCount} Wings · {tower.status}
                  </p>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Feedback Alerts */}
      {actionMsg && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-medium">
          {actionMsg}
        </div>
      )}
      {actionErr && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{actionErr}</span>
        </div>
      )}

      {/* Admin Management Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Assign User Role & Tower/Wing */}
        <div className="glass-panel rounded-2xl p-6 border border-slate-200 space-y-4">
          <div className="flex items-center space-x-2">
            <UserPlus className="w-5 h-5 text-teal-600" />
            <h3 className="text-base font-bold font-display text-slate-900">
              Assign User Role & Tower Scope
            </h3>
          </div>

          <form onSubmit={handleAssignUser} className="space-y-3 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">User Account</label>
              <select
                value={assignUserId}
                onChange={(e) => setAssignUserId(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900"
              >
                {profiles.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.email} ({p.role})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Role</label>
                <select
                  value={assignRole}
                  onChange={(e) => setAssignRole(e.target.value as DbRole)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900"
                >
                  <option value="admin">admin</option>
                  <option value="manager">manager</option>
                  <option value="security">security</option>
                  <option value="resident">resident</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Tower</label>
                <select
                  value={assignTowerId}
                  onChange={(e) => {
                    setAssignTowerId(e.target.value);
                    setAssignWingId('');
                  }}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900"
                >
                  {session.towers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.code} — {t.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Wing (optional / for Residents)
                </label>
                <select
                  value={assignWingId}
                  onChange={(e) => setAssignWingId(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900"
                >
                  <option value="">All Wings in Tower</option>
                  {towerWings.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name} ({w.code})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Unit Number (optional)
                </label>
                <input
                  type="text"
                  value={assignUnit}
                  onChange={(e) => setAssignUnit(e.target.value)}
                  placeholder="e.g. A1-North-302"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || profiles.length === 0 || session.towers.length === 0}
              className="w-full py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold disabled:opacity-50"
            >
              Save Role & Assignment
            </button>
          </form>
        </div>

        {/* Create New Tower */}
        <div className="glass-panel rounded-2xl p-6 border border-slate-200 space-y-4">
          <div className="flex items-center space-x-2">
            <Plus className="w-5 h-5 text-teal-600" />
            <h3 className="text-base font-bold font-display text-slate-900">
              Add New Tower
            </h3>
          </div>

          <form onSubmit={handleCreateTower} className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Tower Code</label>
                <input
                  type="text"
                  required
                  value={newTowerCode}
                  onChange={(e) => setNewTowerCode(e.target.value)}
                  placeholder="e.g. C1"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Cluster</label>
                <input
                  type="text"
                  required
                  value={newTowerCluster}
                  onChange={(e) => setNewTowerCluster(e.target.value)}
                  placeholder="A or B or C"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Tower Name</label>
              <input
                type="text"
                value={newTowerName}
                onChange={(e) => setNewTowerName(e.target.value)}
                placeholder="ORION Tower C1"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold"
            >
              Create Tower
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
