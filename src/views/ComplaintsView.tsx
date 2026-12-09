import React, { useEffect, useState } from 'react';
import {
  Sparkles,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  MessageSquareWarning,
  Send,
  Lock,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { DEMO_SERVICE_REQUESTS } from '../lib/demoAuth';
import type { ServiceRequest, UserSession } from '../types';
import { Badge } from '../components/common/Badge';

interface ComplaintsViewProps {
  session?: UserSession;
  focusedRequestId?: string | null;
}

export const ComplaintsView: React.FC<ComplaintsViewProps> = ({
  session,
  focusedRequestId = null,
}) => {
  const activeTower =
    session?.towers.find((t) => t.code === session.selectedTower) || session?.towers[0];
  const noTowerAssigned = !!session && session.towers.length === 0;
  const isStaff =
    !session || session.dbRole === 'admin' || session.dbRole === 'manager' || session.dbRole === 'security';

  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [loading, setLoading] = useState<boolean>(!!session && !session.isLocalDemo);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const isResident = session?.dbRole === 'resident';
  const residentAssignment = session?.assignments[0];
  const residentTower = residentAssignment?.tower || activeTower;
  const residentWing = residentAssignment?.wing || null;
  const residentUnit = residentAssignment?.unit_number || session?.unitNumber || 'Assigned Unit';

  const [newCategory, setNewCategory] = useState<ServiceRequest['category']>('Plumbing');
  const [newPriority, setNewPriority] = useState<ServiceRequest['priority']>('Medium');
  const [newDescription, setNewDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [aiInputText, setAiInputText] = useState('Water is leaking from the ceiling in Floor 3 corridor.');
  const [aiOutput, setAiOutput] = useState<{ category: string; priority: string; confidence: number } | null>({
    category: 'Plumbing',
    priority: 'High',
    confidence: 94,
  });

  const [filterCategory, setFilterCategory] = useState('All');
  const [filterStatus, setFilterStatus] = useState('All');

  const loadComplaints = async () => {
    if (!activeTower) {
      setRequests([]);
      setLoading(false);
      return;
    }

    if (session?.isLocalDemo) {
      const demoFiltered =
        session.dbRole === 'resident'
          ? DEMO_SERVICE_REQUESTS.filter(
              (r) => r.resident_user_id === session.userId && r.tower_id === activeTower.id
            )
          : DEMO_SERVICE_REQUESTS.filter((r) => r.tower_id === activeTower.id);
      setRequests(demoFiltered);
      setLoading(false);
      return;
    }

    setLoading(true);
    let query = supabase
      .from('service_requests')
      .select('*')
      .eq('tower_id', activeTower.id)
      .order('created_at', { ascending: false });

    if (session?.dbRole === 'resident') {
      query = query.eq('resident_user_id', session.userId);
    }

    const { data, error } = await query;
    if (error) {
      setFeedback({ type: 'error', text: error.message });
      setRequests([]);
    } else {
      setRequests((data || []) as ServiceRequest[]);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadComplaints();
  }, [activeTower?.id, session?.userId, session?.isLocalDemo]);

  const handleClassifyAI = () => {
    const text = aiInputText.toLowerCase();
    let category = 'Other';
    let priority = 'Medium';
    let confidence = 91;

    if (text.includes('water') || text.includes('leak') || text.includes('pipe') || text.includes('plumbing')) {
      category = 'Plumbing';
      priority = 'High';
      confidence = 94;
    } else if (text.includes('light') || text.includes('spark') || text.includes('wire') || text.includes('power') || text.includes('flicker')) {
      category = 'Electrical';
      priority = 'High';
      confidence = 96;
    } else if (text.includes('elevator') || text.includes('lift') || text.includes('stuck')) {
      category = 'Lift';
      priority = 'Critical';
      confidence = 98;
    } else if (text.includes('trash') || text.includes('clean') || text.includes('dirty') || text.includes('bin')) {
      category = 'Cleaning';
      priority = 'Low';
      confidence = 92;
    } else if (text.includes('gate') || text.includes('security') || text.includes('door') || text.includes('badge')) {
      category = 'Security';
      priority = 'High';
      confidence = 95;
    }

    setAiOutput({ category, priority, confidence });
  };

  const handleUpdateStatus = async (id: string, nextStatus: ServiceRequest['status']) => {
    setFeedback(null);
    if (session?.isLocalDemo) {
      setFeedback({
        type: 'error',
        text: 'DEMO MODE (Read-Only): Updating complaint status is disabled in public demo mode.',
      });
      return;
    }
    if (!isStaff || !activeTower) return;

    const { error } = await supabase
      .from('service_requests')
      .update({ status: nextStatus })
      .eq('id', id)
      .eq('tower_id', activeTower.id);

    if (error) {
      setFeedback({ type: 'error', text: error.message });
      return;
    }

    setFeedback({ type: 'success', text: `Complaint status updated to "${nextStatus}".` });
    await loadComplaints();
  };

  const handleSubmitComplaint = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (session?.isLocalDemo) {
      setFeedback({
        type: 'error',
        text: 'DEMO MODE (Read-Only): Submitting complaints is disabled in public demo mode.',
      });
      return;
    }

    if (!session || !isResident || !residentTower || session.assignments.length === 0) {
      setFeedback({
        type: 'error',
        text: 'No tower/wing assignment found for your Resident account.',
      });
      return;
    }

    if (!newDescription.trim()) return;

    setSubmitting(true);
    try {
      const { error } = await supabase.from('service_requests').insert({
        tower_id: residentTower.id,
        wing_id: residentWing?.id || null,
        resident_user_id: session.userId,
        unit_number: residentUnit,
        category: newCategory,
        priority: newPriority,
        description: newDescription.trim(),
        status: 'Registered',
      });

      if (error) {
        setFeedback({ type: 'error', text: error.message });
        return;
      }

      setNewDescription('');
      setFeedback({
        type: 'success',
        text: `Complaint submitted for ${residentTower.name} (${residentUnit}) with status "Registered".`,
      });
      await loadComplaints();
    } finally {
      setSubmitting(false);
    }
  };

  if (noTowerAssigned) {
    return (
      <div className="glass-panel rounded-2xl p-10 border border-slate-200 text-center space-y-3">
        <MessageSquareWarning className="w-10 h-10 text-slate-400 mx-auto" />
        <h2 className="text-lg font-bold font-display text-slate-900">No Tower Assigned</h2>
        <p className="text-xs text-slate-500 max-w-md mx-auto">
          Complaints and service requests are scoped to your assigned tower(s).
        </p>
      </div>
    );
  }

  const filtered = requests.filter((c) => {
    const catMatch = filterCategory === 'All' || c.category === filterCategory;
    const statMatch = filterStatus === 'All' || c.status === filterStatus;
    return catMatch && statMatch;
  });

  const registeredCount = requests.filter((r) => r.status === 'Registered').length;
  const inProgressCount = requests.filter((r) => r.status === 'In Progress').length;
  const resolvedCount = requests.filter((r) => r.status === 'Resolved').length;

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-panel p-4 rounded-2xl border border-slate-200">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Total ({activeTower?.code || 'Scope'})
          </span>
          <div className="text-2xl font-bold font-display text-slate-900 mt-1">{requests.length}</div>
          <span className="text-[11px] text-slate-500">Scoped to assigned tower</span>
        </div>

        <div className="glass-panel p-4 rounded-2xl border border-sky-200 bg-sky-50">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-sky-700">Registered</span>
          <div className="text-2xl font-bold font-display text-slate-900 mt-1">{registeredCount}</div>
          <span className="text-[11px] text-sky-700 font-semibold">New Ticket Queue</span>
        </div>

        <div className="glass-panel p-4 rounded-2xl border border-amber-200 bg-amber-50">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-700">In Progress</span>
          <div className="text-2xl font-bold font-display text-slate-900 mt-1">{inProgressCount}</div>
          <span className="text-[11px] text-amber-700 font-semibold">Active Handling</span>
        </div>

        <div className="glass-panel p-4 rounded-2xl border border-emerald-200 bg-emerald-50">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700">Resolved</span>
          <div className="text-2xl font-bold font-display text-slate-900 mt-1">{resolvedCount}</div>
          <span className="text-[11px] text-emerald-700 font-semibold">Closed Tickets</span>
        </div>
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

      {/* Resident Real Complaint Submission Form */}
      {isResident && (
        <div className="glass-panel p-6 rounded-2xl border border-teal-200 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-200">
            <div>
              <h3 className="text-base font-bold font-display text-slate-900">
                Submit a New Complaint
              </h3>
              <p className="text-xs text-slate-500">
                Scope: <strong>{residentTower?.name}</strong>
                {residentWing ? ` · ${residentWing.name}` : ''} · Unit{' '}
                <strong>{residentUnit}</strong>
              </p>
            </div>
            {session?.isLocalDemo && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-[11px] font-bold text-amber-800">
                <Lock className="w-3 h-3" />
                <span>DEMO · Read-Only</span>
              </span>
            )}
          </div>

          <form onSubmit={handleSubmitComplaint} className="space-y-3 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Category</label>
                <select
                  value={newCategory}
                  disabled={!!session?.isLocalDemo || submitting}
                  onChange={(e) => setNewCategory(e.target.value as ServiceRequest['category'])}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 disabled:opacity-60"
                >
                  <option value="Plumbing">Plumbing</option>
                  <option value="Electrical">Electrical</option>
                  <option value="Cleaning">Cleaning</option>
                  <option value="Security">Security</option>
                  <option value="Parking">Parking</option>
                  <option value="Lift">Lift</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Priority</label>
                <select
                  value={newPriority}
                  disabled={!!session?.isLocalDemo || submitting}
                  onChange={(e) => setNewPriority(e.target.value as ServiceRequest['priority'])}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 disabled:opacity-60"
                >
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                  <option value="Critical">Critical</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Complaint Description</label>
              <textarea
                rows={3}
                required
                disabled={!!session?.isLocalDemo || submitting}
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
                placeholder="Describe the issue in your unit, wing, or tower..."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 placeholder-slate-400 disabled:opacity-60"
              />
            </div>

            <button
              type="submit"
              disabled={!!session?.isLocalDemo || submitting}
              className="px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs inline-flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Send className="w-3.5 h-3.5" />
              <span>
                {session?.isLocalDemo
                  ? 'Submission Disabled in Demo Mode'
                  : submitting
                  ? 'Submitting Complaint...'
                  : 'Submit Complaint'}
              </span>
            </button>
          </form>
        </div>
      )}

      {/* AI COMPLAINT AUTO-CLASSIFIER */}
      <div className="glass-panel p-6 rounded-2xl border border-slate-200 space-y-4">
        <div className="flex items-center space-x-3 pb-3 border-b border-slate-200">
          <div className="p-2.5 rounded-xl bg-teal-50 text-teal-600 border border-teal-200">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold font-display text-slate-900">AI Complaint Classification Sandbox</h3>
            <p className="text-xs text-slate-500">
              Natural Language Processing model auto-categorizes issue text and assigns SLA priority.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
          <div className="md:col-span-2 space-y-2">
            <label className="block text-xs font-semibold text-slate-600">
              Test Complaint Description Text:
            </label>
            <div className="flex space-x-2">
              <input
                type="text"
                value={aiInputText}
                onChange={(e) => setAiInputText(e.target.value)}
                className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-900 placeholder-slate-500 focus:outline-none focus:border-teal-300"
                placeholder="e.g. Elevator produces noise on 3rd floor..."
              />
              <button
                onClick={handleClassifyAI}
                className="px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs shadow-md flex items-center space-x-1.5 shrink-0"
              >
                <span>Run AI Classifier</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {aiOutput && (
            <div className="glass-card p-4 rounded-xl border border-teal-200 bg-teal-50 space-y-2 font-mono text-xs">
              <div className="flex items-center justify-between text-slate-500">
                <span>Predicted Category:</span>
                <span className="font-bold text-slate-900 text-sm">{aiOutput.category}</span>
              </div>
              <div className="flex items-center justify-between text-slate-500">
                <span>SLA Priority:</span>
                <Badge variant={aiOutput.priority === 'High' || aiOutput.priority === 'Critical' ? 'danger' : 'info'}>
                  {aiOutput.priority}
                </Badge>
              </div>
              <div className="flex items-center justify-between text-slate-500">
                <span>Model Confidence:</span>
                <span className="font-bold text-emerald-700">{aiOutput.confidence}%</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Complaint Tickets Table */}
      <div className="glass-panel p-6 rounded-2xl border border-slate-200 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <h3 className="text-base font-bold font-display text-slate-900">
              Complaints &amp; Service Requests ({activeTower?.code || 'Assigned Scope'})
            </h3>
            <p className="text-xs text-slate-500">Filter tickets by category and resolution status</p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="bg-slate-50 border border-slate-200 text-slate-600 rounded-lg px-3 py-1.5 text-xs outline-none focus:border-teal-300"
            >
              <option value="All">All Categories</option>
              <option value="Electrical">Electrical</option>
              <option value="Plumbing">Plumbing</option>
              <option value="Cleaning">Cleaning</option>
              <option value="Security">Security</option>
              <option value="Parking">Parking</option>
              <option value="Lift">Lift</option>
              <option value="Other">Other</option>
            </select>

            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="bg-slate-50 border border-slate-200 text-slate-600 rounded-lg px-3 py-1.5 text-xs outline-none focus:border-teal-300"
            >
              <option value="All">All Statuses</option>
              <option value="Registered">Registered</option>
              <option value="In Progress">In Progress</option>
              <option value="Resolved">Resolved</option>
            </select>
          </div>
        </div>

        {loading ? (
          <p className="text-xs text-slate-500 py-4 text-center">Loading complaints...</p>
        ) : filtered.length === 0 ? (
          <div className="p-6 rounded-xl bg-slate-50 border border-slate-200 text-center text-xs text-slate-500">
            No complaints or service requests found for {activeTower?.name || 'your scope'}.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-mono text-[11px] uppercase tracking-wider">
                <tr>
                  <th className="p-3 rounded-l-lg">Unit</th>
                  <th className="p-3">Category</th>
                  <th className="p-3">Description</th>
                  <th className="p-3">Priority</th>
                  <th className="p-3">Status</th>
                  <th className="p-3 rounded-r-lg">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filtered.map((cmp) => {
                  const isFocused = !!focusedRequestId && cmp.id === focusedRequestId;
                  return (
                  <tr
                    key={cmp.id}
                    className={`transition-colors ${
                      isFocused
                        ? 'bg-amber-50/80 ring-1 ring-inset ring-amber-300'
                        : 'hover:bg-slate-100'
                    }`}
                  >
                    <td className="p-3 font-mono font-bold text-teal-600">
                      <span>{cmp.unit_number}</span>
                      {isFocused && (
                        <span className="ml-2 px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px]">
                          Selected
                        </span>
                      )}
                    </td>
                    <td className="p-3 text-slate-800 font-medium">{cmp.category}</td>
                    <td className="p-3 text-slate-600 max-w-xs">{cmp.description}</td>
                    <td className="p-3">
                      <Badge
                        variant={
                          cmp.priority === 'Critical'
                            ? 'danger'
                            : cmp.priority === 'High'
                            ? 'warning'
                            : 'info'
                        }
                      >
                        {cmp.priority}
                      </Badge>
                    </td>
                    <td className="p-3">
                      {isStaff ? (
                        <select
                          value={cmp.status}
                          onChange={(e) =>
                            handleUpdateStatus(cmp.id, e.target.value as ServiceRequest['status'])
                          }
                          className="bg-white border border-slate-200 rounded-lg px-2 py-1 text-[11px] font-semibold text-slate-700"
                        >
                          <option value="Registered">Registered</option>
                          <option value="In Progress">In Progress</option>
                          <option value="Resolved">Resolved</option>
                        </select>
                      ) : (
                        <Badge
                          variant={
                            cmp.status === 'Resolved'
                              ? 'success'
                              : cmp.status === 'In Progress'
                              ? 'warning'
                              : 'info'
                          }
                        >
                          {cmp.status}
                        </Badge>
                      )}
                    </td>
                    <td className="p-3 text-slate-500 font-mono">
                      {cmp.created_at.slice(0, 10)}
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
