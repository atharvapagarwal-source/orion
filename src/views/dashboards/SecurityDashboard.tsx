import React, { useEffect, useState } from 'react';
import {
  ShieldAlert,
  UserCheck,
  Video,
  Flame,
  Plus,
  CheckCircle2,
  LogOut,
  Lock,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { DEMO_INCIDENTS, DEMO_VISITORS } from '../../lib/demoAuth';
import { Badge } from '../../components/common/Badge';
import { KPICard } from '../../components/common/KPICard';
import type { SecurityIncident, UserSession, VisitorLog } from '../../types';

interface SecurityDashboardProps {
  session: UserSession;
  onSelectTower: (towerCode: string) => void;
  onNavigate: (view: string) => void;
}

export const SecurityDashboard: React.FC<SecurityDashboardProps> = ({
  session,
  onSelectTower,
  onNavigate,
}) => {
  const activeTower =
    session.towers.find((t) => t.code === session.selectedTower) || session.towers[0];

  const [incidents, setIncidents] = useState<SecurityIncident[]>([]);
  const [visitors, setVisitors] = useState<VisitorLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [demoNoticeMsg, setDemoNoticeMsg] = useState<string | null>(null);

  // New Incident Form
  const [incidentTitle, setIncidentTitle] = useState('');
  const [incidentLocation, setIncidentLocation] = useState('');
  const [incidentSeverity, setIncidentSeverity] = useState<SecurityIncident['severity']>('Warning');

  // New Visitor Form
  const [visitorName, setVisitorName] = useState('');
  const [visitorPurpose, setVisitorPurpose] = useState('');
  const [hostUnit, setHostUnit] = useState('');

  const loadSecurityData = async () => {
    if (!activeTower) {
      setLoading(false);
      return;
    }
    if (session.isLocalDemo) {
      setIncidents(DEMO_INCIDENTS.filter((i) => i.tower_id === activeTower.id));
      setVisitors(DEMO_VISITORS.filter((v) => v.tower_id === activeTower.id));
      setLoading(false);
      return;
    }
    setLoading(true);
    const [incRes, visRes] = await Promise.all([
      supabase
        .from('security_incidents')
        .select('*')
        .eq('tower_id', activeTower.id)
        .order('created_at', { ascending: false })
        .limit(15),
      supabase
        .from('visitor_logs')
        .select('*')
        .eq('tower_id', activeTower.id)
        .order('entry_time', { ascending: false })
        .limit(15),
    ]);

    if (!incRes.error && incRes.data) setIncidents(incRes.data as SecurityIncident[]);
    if (!visRes.error && visRes.data) setVisitors(visRes.data as VisitorLog[]);
    setLoading(false);
  };

  useEffect(() => {
    loadSecurityData();
  }, [activeTower?.id]);

  const handleLogIncident = async (e: React.FormEvent) => {
    e.preventDefault();
    if (session.isLocalDemo) {
      setDemoNoticeMsg('DEMO MODE (Read-Only): Logging incidents is disabled in public demo mode.');
      return;
    }
    if (!activeTower || !incidentTitle.trim()) return;
    const { error } = await supabase.from('security_incidents').insert({
      tower_id: activeTower.id,
      title: incidentTitle.trim(),
      location: incidentLocation.trim() || `${activeTower.name} Gate`,
      severity: incidentSeverity,
      status: 'Active',
      reported_by: session.userId,
    });
    if (!error) {
      setIncidentTitle('');
      setIncidentLocation('');
      await loadSecurityData();
    }
  };

  const handleResolveIncident = async (id: string) => {
    if (session.isLocalDemo) {
      setDemoNoticeMsg('DEMO MODE (Read-Only): Resolving incidents is disabled in public demo mode.');
      return;
    }
    const { error } = await supabase
      .from('security_incidents')
      .update({ status: 'Resolved' })
      .eq('id', id);
    if (!error) await loadSecurityData();
  };

  const handleCheckInVisitor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (session.isLocalDemo) {
      setDemoNoticeMsg('DEMO MODE (Read-Only): Visitor check-in is disabled in public demo mode.');
      return;
    }
    if (!activeTower || !visitorName.trim() || !hostUnit.trim()) return;
    const badgeCode = `VIS-${activeTower.code}-${Math.floor(100 + Math.random() * 900)}`;
    const { error } = await supabase.from('visitor_logs').insert({
      tower_id: activeTower.id,
      visitor_name: visitorName.trim(),
      purpose: visitorPurpose.trim() || 'Guest Visit',
      host_unit: hostUnit.trim(),
      badge_code: badgeCode,
      status: 'Checked In',
      logged_by: session.userId,
    });
    if (!error) {
      setVisitorName('');
      setVisitorPurpose('');
      setHostUnit('');
      await loadSecurityData();
    }
  };

  const handleCheckOutVisitor = async (id: string) => {
    if (session.isLocalDemo) {
      setDemoNoticeMsg('DEMO MODE (Read-Only): Visitor check-out is disabled in public demo mode.');
      return;
    }
    const { error } = await supabase
      .from('visitor_logs')
      .update({ status: 'Checked Out', exit_time: new Date().toISOString() })
      .eq('id', id);
    if (!error) await loadSecurityData();
  };

  if (session.towers.length === 0) {
    return (
      <div className="glass-panel rounded-2xl p-10 border border-slate-200 text-center space-y-3">
        <Lock className="w-10 h-10 text-amber-500 mx-auto" />
        <h2 className="text-lg font-bold font-display text-slate-900">No Tower Assigned</h2>
        <p className="text-xs text-slate-500 max-w-md mx-auto">
          Your Security account has no assigned tower in <code>user_assignments</code>.
          Contact an Administrator to assign your security post.
        </p>
      </div>
    );
  }

  const activeIncidentsCount = incidents.filter((i) => i.status !== 'Resolved').length;
  const checkedInCount = visitors.filter((v) => v.status === 'Checked In').length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="glass-panel rounded-2xl p-6 border border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-700 text-xs font-semibold">
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>Security Desk (/security)</span>
          </div>
          <h1 className="text-2xl font-bold font-display text-slate-900">
            {activeTower?.name} — Security & Access Control
          </h1>
          <p className="text-xs text-slate-500">
            Scoped strictly to assigned tower(s): {session.towers.map((t) => t.code).join(', ')}.
          </p>
        </div>

        {session.towers.length > 1 && (
          <div className="flex flex-wrap gap-2">
            {session.towers.map((t) => (
              <button
                key={t.id}
                onClick={() => onSelectTower(t.code)}
                className={`px-3 py-2 rounded-xl text-xs font-bold border ${
                  t.id === activeTower?.id
                    ? 'bg-teal-600 text-white border-teal-600'
                    : 'bg-white text-slate-700 border-slate-200'
                }`}
              >
                {t.code}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* KPIs */}
      {demoNoticeMsg && (
        <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 font-medium">
          {demoNoticeMsg}
        </div>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard
          title="Active Incidents"
          value={activeIncidentsCount}
          subtext={`Tower ${activeTower?.code}`}
          icon={ShieldAlert}
          iconColor="text-rose-600"
        />
        <KPICard
          title="Visitors On-Site"
          value={checkedInCount}
          subtext="Currently checked in"
          icon={UserCheck}
          iconColor="text-teal-600"
        />
        <KPICard
          title="CCTV Surveillance"
          value="Live"
          subtext="Open camera feeds"
          icon={Video}
          iconColor="text-indigo-600"
          onClick={() => onNavigate('cctv')}
        />
        <KPICard
          title="Fire & Emergency"
          value="Monitored"
          subtext="Safety protocols"
          icon={Flame}
          iconColor="text-amber-600"
          onClick={() => onNavigate('emergency')}
        />
      </div>

      {/* Incidents & Visitor Workflows */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Security Incidents */}
        <div className="glass-panel rounded-2xl p-6 border border-slate-200 space-y-4">
          <h3 className="text-base font-bold font-display text-slate-900">
            Tower {activeTower?.code} Security Incidents
          </h3>

          <form onSubmit={handleLogIncident} className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
            <input
              type="text"
              required
              value={incidentTitle}
              onChange={(e) => setIncidentTitle(e.target.value)}
              placeholder="Incident summary..."
              className="sm:col-span-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900"
            />
            <select
              value={incidentSeverity}
              onChange={(e) => setIncidentSeverity(e.target.value as SecurityIncident['severity'])}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900"
            >
              <option value="Info">Info</option>
              <option value="Warning">Warning</option>
              <option value="Critical">Critical</option>
            </select>
            <input
              type="text"
              value={incidentLocation}
              onChange={(e) => setIncidentLocation(e.target.value)}
              placeholder="Location (e.g. Main Lobby)"
              className="sm:col-span-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900"
            />
            <button
              type="submit"
              className="bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-xl px-3 py-2 flex items-center justify-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Log</span>
            </button>
          </form>

          {loading ? (
            <p className="text-xs text-slate-500">Loading incidents...</p>
          ) : incidents.length === 0 ? (
            <div className="p-6 rounded-xl bg-slate-50 border border-slate-200 text-center text-xs text-slate-500">
              No security incidents recorded for Tower {activeTower?.code}.
            </div>
          ) : (
            <div className="space-y-2.5">
              {incidents.map((inc) => (
                <div
                  key={inc.id}
                  className="p-3.5 rounded-xl bg-white border border-slate-200 flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <Badge
                        variant={
                          inc.severity === 'Critical'
                            ? 'danger'
                            : inc.severity === 'Warning'
                            ? 'warning'
                            : 'info'
                        }
                      >
                        {inc.severity}
                      </Badge>
                      <span className="text-xs font-bold text-slate-900">{inc.title}</span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1">
                      {inc.location} · Status: <strong>{inc.status}</strong>
                    </p>
                  </div>
                  {inc.status !== 'Resolved' && (
                    <button
                      onClick={() => handleResolveIncident(inc.id)}
                      className="px-2.5 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-bold hover:bg-emerald-100 flex items-center gap-1 shrink-0"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Resolve</span>
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Visitor Access Logs */}
        <div className="glass-panel rounded-2xl p-6 border border-slate-200 space-y-4">
          <h3 className="text-base font-bold font-display text-slate-900">
            Tower {activeTower?.code} Visitor & Gate Logs
          </h3>

          <form onSubmit={handleCheckInVisitor} className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
            <input
              type="text"
              required
              value={visitorName}
              onChange={(e) => setVisitorName(e.target.value)}
              placeholder="Visitor full name"
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900"
            />
            <input
              type="text"
              required
              value={hostUnit}
              onChange={(e) => setHostUnit(e.target.value)}
              placeholder="Host unit (e.g. A1-302)"
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900"
            />
            <button
              type="submit"
              className="bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl px-3 py-2"
            >
              Check In Visitor
            </button>
            <input
              type="text"
              value={visitorPurpose}
              onChange={(e) => setVisitorPurpose(e.target.value)}
              placeholder="Purpose (optional, e.g. Delivery / Vendor)"
              className="sm:col-span-3 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900"
            />
          </form>

          {loading ? (
            <p className="text-xs text-slate-500">Loading visitor logs...</p>
          ) : visitors.length === 0 ? (
            <div className="p-6 rounded-xl bg-slate-50 border border-slate-200 text-center text-xs text-slate-500">
              No visitor entries logged for Tower {activeTower?.code}.
            </div>
          ) : (
            <div className="space-y-2.5">
              {visitors.map((v) => (
                <div
                  key={v.id}
                  className="p-3.5 rounded-xl bg-white border border-slate-200 flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-900">{v.visitor_name}</span>
                      <span className="text-[10px] font-mono text-teal-700 bg-teal-50 px-1.5 py-0.5 rounded border border-teal-200">
                        {v.badge_code}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1">
                      Unit: {v.host_unit} · {v.purpose}
                    </p>
                  </div>
                  {v.status === 'Checked In' ? (
                    <button
                      onClick={() => handleCheckOutVisitor(v.id)}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-100 border border-slate-200 text-slate-700 text-[11px] font-bold hover:bg-slate-200 flex items-center gap-1 shrink-0"
                    >
                      <LogOut className="w-3 h-3" />
                      <span>Check Out</span>
                    </button>
                  ) : (
                    <Badge variant="neutral">Checked Out</Badge>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
