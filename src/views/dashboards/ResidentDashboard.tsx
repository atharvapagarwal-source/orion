import React, { useEffect, useState } from 'react';
import {
  Home,
  Megaphone,
  MessageSquarePlus,
  Car,
  Trash2,
  Lock,
  Send,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { DEMO_NOTICES, DEMO_SERVICE_REQUESTS } from '../../lib/demoAuth';
import { Badge } from '../../components/common/Badge';
import { KPICard } from '../../components/common/KPICard';
import type { ResidentNotice, ServiceRequest, UserSession } from '../../types';

interface ResidentDashboardProps {
  session: UserSession;
  onNavigate: (view: string) => void;
}

export const ResidentDashboard: React.FC<ResidentDashboardProps> = ({
  session,
  onNavigate,
}) => {
  const assignment = session.assignments[0];
  const activeTower = assignment?.tower || session.towers[0];
  const activeWing = assignment?.wing || null;
  const unitNumber = assignment?.unit_number || session.unitNumber || 'Unassigned Unit';

  const [notices, setNotices] = useState<ResidentNotice[]>([]);
  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [loading, setLoading] = useState(true);

  const [category, setCategory] = useState<ServiceRequest['category']>('Plumbing');
  const [priority, setPriority] = useState<ServiceRequest['priority']>('Medium');
  const [description, setDescription] = useState('');
  const [submitErr, setSubmitErr] = useState<string | null>(null);

  const loadResidentData = async () => {
    if (!activeTower) {
      setLoading(false);
      return;
    }
    if (session.isLocalDemo) {
      setNotices(
        DEMO_NOTICES.filter(
          (n) => n.tower_id === activeTower.id && (n.wing_id === null || n.wing_id === activeWing?.id)
        )
      );
      setRequests(
        DEMO_SERVICE_REQUESTS.filter(
          (r) => r.resident_user_id === session.userId && r.tower_id === activeTower.id
        )
      );
      setLoading(false);
      return;
    }
    setLoading(true);
    const [noticeRes, reqRes] = await Promise.all([
      supabase
        .from('resident_notices')
        .select('*')
        .eq('tower_id', activeTower.id)
        .order('published_at', { ascending: false })
        .limit(10),
      supabase
        .from('service_requests')
        .select('*')
        .eq('resident_user_id', session.userId)
        .order('created_at', { ascending: false })
        .limit(15),
    ]);

    if (!noticeRes.error && noticeRes.data) setNotices(noticeRes.data as ResidentNotice[]);
    if (!reqRes.error && reqRes.data) setRequests(reqRes.data as ServiceRequest[]);
    setLoading(false);
  };

  useEffect(() => {
    loadResidentData();
  }, [activeTower?.id, session.userId]);

  const handleSubmitRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitErr(null);
    if (session.isLocalDemo) {
      setSubmitErr('DEMO MODE (Read-Only): Submitting service requests is disabled in public demo mode.');
      return;
    }
    if (!activeTower || !description.trim()) return;

    const { error } = await supabase.from('service_requests').insert({
      tower_id: activeTower.id,
      wing_id: activeWing?.id || null,
      resident_user_id: session.userId,
      unit_number: unitNumber,
      category,
      priority,
      description: description.trim(),
      status: 'Registered',
    });

    if (error) {
      setSubmitErr(error.message);
      return;
    }

    setDescription('');
    await loadResidentData();
  };

  if (!activeTower || session.assignments.length === 0) {
    return (
      <div className="glass-panel rounded-2xl p-10 border border-slate-200 text-center space-y-3">
        <Lock className="w-10 h-10 text-emerald-600 mx-auto" />
        <h2 className="text-lg font-bold font-display text-slate-900">
          No Tower or Wing Assigned
        </h2>
        <p className="text-xs text-slate-500 max-w-md mx-auto">
          Your Resident account is not yet linked to a tower and wing in <code>user_assignments</code>.
          Contact an Administrator to assign your residence.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="glass-panel rounded-2xl p-6 border border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold">
            <Home className="w-3.5 h-3.5" />
            <span>Resident Portal (/resident)</span>
          </div>
          <h1 className="text-2xl font-bold font-display text-slate-900">
            {activeTower.name} {activeWing ? `· ${activeWing.name}` : ''}
          </h1>
          <p className="text-xs text-slate-500">
            Unit: <strong className="text-slate-800">{unitNumber}</strong> · Private to your tower & wing scope.
          </p>
        </div>

        <Badge variant="success" size="md">
          Tower {activeTower.code} {activeWing ? `· ${activeWing.code} Wing` : ''}
        </Badge>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard
          title="Wing Notices"
          value={notices.length}
          subtext={`Tower ${activeTower.code}`}
          icon={Megaphone}
          iconColor="text-teal-600"
        />
        <KPICard
          title="My Service Requests"
          value={requests.length}
          subtext="Private to your account"
          icon={MessageSquarePlus}
          iconColor="text-indigo-600"
        />
        <KPICard
          title="Smart Parking"
          value="Check Slots"
          subtext="Deck availability"
          icon={Car}
          iconColor="text-emerald-600"
          onClick={() => onNavigate('parking')}
        />
        <KPICard
          title="Waste & Recycling"
          value="Schedule"
          subtext="Collection & sorting"
          icon={Trash2}
          iconColor="text-amber-600"
          onClick={() => onNavigate('waste')}
        />
      </div>

      {/* Notices & Personal Service Requests */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Notices */}
        <div className="glass-panel rounded-2xl p-6 border border-slate-200 space-y-4">
          <h3 className="text-base font-bold font-display text-slate-900">
            Notices for {activeTower.code} {activeWing ? `(${activeWing.name})` : ''}
          </h3>

          {loading ? (
            <p className="text-xs text-slate-500">Loading notices...</p>
          ) : notices.length === 0 ? (
            <div className="p-6 rounded-xl bg-slate-50 border border-slate-200 text-center text-xs text-slate-500">
              No notices published for your tower and wing.
            </div>
          ) : (
            <div className="space-y-3">
              {notices.map((n) => (
                <div key={n.id} className="p-4 rounded-xl bg-white border border-slate-200 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-sm font-bold text-slate-900">{n.title}</h4>
                    <Badge variant="info">{n.wing_id ? `${activeWing?.code || 'Wing'}` : 'Tower-Wide'}</Badge>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{n.body}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* My Service Requests */}
        <div className="glass-panel rounded-2xl p-6 border border-slate-200 space-y-4">
          <h3 className="text-base font-bold font-display text-slate-900">
            My Service Requests ({unitNumber})
          </h3>

          <form onSubmit={handleSubmitRequest} className="space-y-3 text-xs">
            {submitErr && (
              <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700">
                {submitErr}
              </div>
            )}
            <div className="grid grid-cols-2 gap-2">
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ServiceRequest['category'])}
                className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900"
              >
                <option value="Plumbing">Plumbing</option>
                <option value="Electrical">Electrical</option>
                <option value="Cleaning">Cleaning</option>
                <option value="Lift">Lift</option>
                <option value="Parking">Parking</option>
                <option value="Other">Other</option>
              </select>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as ServiceRequest['priority'])}
                className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900"
              >
                <option value="Low">Low Priority</option>
                <option value="Medium">Medium Priority</option>
                <option value="High">High Priority</option>
              </select>
            </div>
            <textarea
              rows={2}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe your maintenance or service request..."
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold flex items-center gap-2"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Submit Request</span>
            </button>
          </form>

          {loading ? (
            <p className="text-xs text-slate-500">Loading your requests...</p>
          ) : requests.length === 0 ? (
            <div className="p-6 rounded-xl bg-slate-50 border border-slate-200 text-center text-xs text-slate-500">
              You have not submitted any service requests yet.
            </div>
          ) : (
            <div className="space-y-2.5">
              {requests.map((r) => (
                <div
                  key={r.id}
                  className="p-3.5 rounded-xl bg-white border border-slate-200 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-900">{r.category}</span>
                      <Badge variant={r.status === 'Resolved' ? 'success' : 'warning'}>
                        {r.status}
                      </Badge>
                    </div>
                    <p className="text-xs text-slate-600 mt-1 truncate">{r.description}</p>
                  </div>
                  <span className="text-[10px] font-mono text-slate-400 shrink-0">{r.priority}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
