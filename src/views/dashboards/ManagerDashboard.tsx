import React, { useEffect, useState } from 'react';
import {
  Building2,
  Zap,
  Sun,
  MessageSquareWarning,
  Megaphone,
  ArrowRight,
  Send,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { fetchEnergyForDate, type EnergyDaySummary } from '../../lib/energyService';
import { DEMO_NOTICES, DEMO_SERVICE_REQUESTS } from '../../lib/demoAuth';
import { Badge } from '../../components/common/Badge';
import { KPICard } from '../../components/common/KPICard';
import { DataDateSelector } from '../../components/common/DataDateSelector';
import type { ResidentNotice, ServiceRequest, UserSession } from '../../types';

interface ManagerDashboardProps {
  session: UserSession;
  onSelectTower: (towerCode: string) => void;
  onNavigate: (view: string) => void;
  selectedDate: string;
  availableDates: string[];
  datesError?: string | null;
  onDateChange: (date: string) => void;
}

export const ManagerDashboard: React.FC<ManagerDashboardProps> = ({
  session,
  onSelectTower,
  onNavigate,
  selectedDate,
  availableDates,
  datesError = null,
  onDateChange,
}) => {
  const activeTower =
    session.towers.find((t) => t.code === session.selectedTower) || session.towers[0];

  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [notices, setNotices] = useState<ResidentNotice[]>([]);
  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeBody, setNoticeBody] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [energySummary, setEnergySummary] = useState<EnergyDaySummary | null>(null);
  const [energyError, setEnergyError] = useState<string | null>(null);

  const loadManagerData = async () => {
    if (!activeTower) return;

    if (session.isLocalDemo) {
      setRequests(DEMO_SERVICE_REQUESTS.filter((r) => r.tower_id === activeTower.id));
      setNotices(DEMO_NOTICES.filter((n) => n.tower_id === activeTower.id));
    } else {
      const [reqRes, noticeRes] = await Promise.all([
        supabase
          .from('service_requests')
          .select('*')
          .eq('tower_id', activeTower.id)
          .order('created_at', { ascending: false })
          .limit(10),
        supabase
          .from('resident_notices')
          .select('*')
          .eq('tower_id', activeTower.id)
          .order('published_at', { ascending: false })
          .limit(5),
      ]);

      if (!reqRes.error && reqRes.data) setRequests(reqRes.data as ServiceRequest[]);
      if (!noticeRes.error && noticeRes.data) setNotices(noticeRes.data as ResidentNotice[]);
    }

    if (selectedDate) {
      try {
        setEnergyError(null);
        const summary = await fetchEnergyForDate(
          activeTower.building_id,
          selectedDate,
          !!session.isLocalDemo
        );
        setEnergySummary(summary);
      } catch (err) {
        setEnergySummary(null);
        setEnergyError(err instanceof Error ? err.message : 'Unable to fetch energy data.');
      }
    }
  };

  useEffect(() => {
    loadManagerData();
  }, [activeTower?.id, selectedDate, session.isLocalDemo]);

  const handlePublishNotice = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (session.isLocalDemo) {
      setFeedback({ type: 'error', text: 'DEMO MODE (Read-Only): Publishing notices is disabled in public demo mode.' });
      return;
    }
    if (!activeTower || !noticeTitle.trim() || !noticeBody.trim()) return;

    const { error } = await supabase.from('resident_notices').insert({
      tower_id: activeTower.id,
      wing_id: null,
      title: noticeTitle.trim(),
      body: noticeBody.trim(),
      category: 'General',
      published_by: session.userId,
    });

    if (error) {
      setFeedback({ type: 'error', text: error.message });
      return;
    }

    setNoticeTitle('');
    setNoticeBody('');
    setFeedback({ type: 'success', text: `Notice published to ${activeTower.code}.` });
    await loadManagerData();
  };

  const handleUpdateStatus = async (id: string, status: ServiceRequest['status']) => {
    setFeedback(null);
    if (session.isLocalDemo) {
      setFeedback({ type: 'error', text: 'DEMO MODE (Read-Only): Updating request status is disabled in public demo mode.' });
      return;
    }
    const { error } = await supabase.from('service_requests').update({ status }).eq('id', id);
    if (error) {
      setFeedback({ type: 'error', text: error.message });
      return;
    }
    setFeedback({ type: 'success', text: `Service request updated to "${status}".` });
    await loadManagerData();
  };

  if (session.towers.length === 0) {
    return (
      <div className="glass-panel rounded-2xl p-10 border border-slate-200 text-center space-y-3">
        <Building2 className="w-10 h-10 text-slate-400 mx-auto" />
        <h2 className="text-lg font-bold font-display text-slate-900">No Towers Assigned</h2>
        <p className="text-xs text-slate-500 max-w-md mx-auto">
          Your Manager account does not currently have any tower assignments in <code>user_assignments</code>.
          Contact an Administrator to assign your towers.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="glass-panel rounded-2xl p-6 border border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-semibold">
            <Building2 className="w-3.5 h-3.5" />
            <span>Manager Operations (/manager)</span>
          </div>
          <h1 className="text-2xl font-bold font-display text-slate-900">
            {activeTower?.name} — Operations Overview
          </h1>
          <p className="text-xs text-slate-500">
            Assigned Towers: {session.towers.map((t) => t.code).join(', ')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <DataDateSelector
            selectedDate={selectedDate}
            availableDates={availableDates}
            onDateChange={onDateChange}
            error={datesError}
          />
          {session.towers.map((t) => (
            <button
              key={t.id}
              onClick={() => onSelectTower(t.code)}
              className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all ${
                t.id === activeTower?.id
                  ? 'bg-teal-600 text-white border-teal-600'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-teal-300'
              }`}
            >
              {t.code} ({t.health_score}%)
            </button>
          ))}
        </div>
      </div>

      {/* KPIs */}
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
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard
          title="Historical Grid Usage"
          value={
            energyError
              ? 'Fetch Error'
              : energySummary?.hasEnergyReadings
              ? `${energySummary.dailyGrid.toFixed(2)} kWh`
              : 'No readings for this date'
          }
          subtext={`Historical · ${selectedDate || 'No date'} (UTC)`}
          icon={Zap}
          onClick={() => onNavigate('energy')}
        />
        <KPICard
          title="Historical Solar Yield"
          value={
            energyError
              ? 'Fetch Error'
              : energySummary?.hasSolarReadings
              ? `${energySummary.dailySolar.toFixed(2)} kWh`
              : 'No readings for this date'
          }
          subtext={`PV Roof + Facade (${selectedDate || 'UTC'})`}
          icon={Sun}
          iconColor="text-emerald-600"
          onClick={() => onNavigate('energy')}
        />
        <KPICard
          title="Tower Service Requests"
          value={requests.length}
          subtext="Scoped to assigned tower"
          icon={MessageSquareWarning}
          iconColor="text-amber-600"
        />
        <KPICard
          title="Published Notices"
          value={notices.length}
          subtext={`Tower ${activeTower?.code}`}
          icon={Megaphone}
          iconColor="text-indigo-600"
        />
      </div>

      {/* Operations Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Service Requests */}
        <div className="glass-panel rounded-2xl p-6 border border-slate-200 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold font-display text-slate-900">
              Service Requests ({activeTower?.code})
            </h3>
            <button
              onClick={() => onNavigate('maintenance')}
              className="text-xs font-semibold text-teal-700 hover:underline flex items-center gap-1"
            >
              <span>Maintenance</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {requests.length === 0 ? (
            <div className="p-6 rounded-xl bg-slate-50 border border-slate-200 text-center text-xs text-slate-500">
              No service requests for {activeTower?.name}.
            </div>
          ) : (
            <div className="space-y-2.5">
              {requests.map((req) => (
                <div
                  key={req.id}
                  className="p-3.5 rounded-xl bg-white border border-slate-200 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-900">{req.unit_number}</span>
                      <Badge variant={req.status === 'Resolved' ? 'success' : 'warning'}>
                        {req.status}
                      </Badge>
                    </div>
                    <p className="text-xs text-slate-600 mt-1 truncate">{req.description}</p>
                  </div>
                  <select
                    value={req.status}
                    onChange={(e) =>
                      handleUpdateStatus(req.id, e.target.value as ServiceRequest['status'])
                    }
                    className="bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-[11px] font-semibold text-slate-700"
                  >
                    <option value="Registered">Registered</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Resolved">Resolved</option>
                  </select>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Publish Tower Notice */}
        <div className="glass-panel rounded-2xl p-6 border border-slate-200 space-y-4">
          <h3 className="text-base font-bold font-display text-slate-900">
            Publish Tower Notice ({activeTower?.code})
          </h3>
          <form onSubmit={handlePublishNotice} className="space-y-3 text-xs">
            <input
              type="text"
              required
              value={noticeTitle}
              onChange={(e) => setNoticeTitle(e.target.value)}
              placeholder="Notice title (e.g. Lift Maintenance Window)"
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900"
            />
            <textarea
              rows={3}
              required
              value={noticeBody}
              onChange={(e) => setNoticeBody(e.target.value)}
              placeholder="Write announcement for residents of this tower..."
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold flex items-center gap-2"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Publish to {activeTower?.code}</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
