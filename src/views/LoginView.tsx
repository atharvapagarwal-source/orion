import React, { useState, useEffect } from 'react';
import {
  Box,
  Lock,
  Mail,
  ShieldCheck,
  ArrowRight,
  Crown,
  Building2,
  ShieldAlert,
  Home,
  AlertCircle,
  Loader2,
  Database,
  FlaskConical,
} from 'lucide-react';
import type { DbRole, UserSession } from '../types';
import { signInWithPortal } from '../lib/auth';
import { getDemoCredentialsForRole, isDemoLoginEnabled } from '../lib/demoAuth';

interface LoginViewProps {
  onLogin: (session: UserSession) => void;
  initialPortal?: DbRole;
}

const PORTAL_CONFIG: Record<
  DbRole,
  {
    label: string;
    pageTitle: string;
    subtitle: string;
    badge: string;
    scopeNote: string;
    icon: React.ElementType;
    accentBg: string;
    accentText: string;
    accentBorder: string;
    buttonGradient: string;
    placeholderEmail: string;
  }
> = {
  admin: {
    label: 'Admin Login',
    pageTitle: 'Admin & Owner Portal',
    subtitle: 'Building-wide management across all towers, wings, and user assignments.',
    badge: 'All Towers Scope',
    scopeNote: 'Verified against your database profile. Admins have access to all configured towers.',
    icon: Crown,
    accentBg: 'bg-teal-50',
    accentText: 'text-teal-700',
    accentBorder: 'border-teal-200',
    buttonGradient: 'from-teal-600 to-emerald-600 hover:from-teal-500 hover:to-emerald-500 shadow-teal-600/20',
    placeholderEmail: 'admin@orion.smartbuilding.edu',
  },
  manager: {
    label: 'Manager Login',
    pageTitle: 'Tower Manager Portal',
    subtitle: 'Operational control, energy telemetry, and maintenance for assigned towers.',
    badge: 'Assigned Towers Scope',
    scopeNote: 'Access is strictly scoped by your database tower assignments (e.g. A1, A2).',
    icon: Building2,
    accentBg: 'bg-indigo-50',
    accentText: 'text-indigo-700',
    accentBorder: 'border-indigo-200',
    buttonGradient: 'from-indigo-600 to-teal-600 hover:from-indigo-500 hover:to-teal-500 shadow-indigo-600/20',
    placeholderEmail: 'manager@orion.smartbuilding.edu',
  },
  security: {
    label: 'Security Login',
    pageTitle: 'Security Desk Portal',
    subtitle: 'Incidents, visitor gate logs, and surveillance for assigned tower(s).',
    badge: 'Assigned Security Scope',
    scopeNote: 'Restricted by Row Level Security to only your assigned tower(s).',
    icon: ShieldAlert,
    accentBg: 'bg-amber-50',
    accentText: 'text-amber-700',
    accentBorder: 'border-amber-200',
    buttonGradient: 'from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 shadow-amber-600/20',
    placeholderEmail: 'security@orion.smartbuilding.edu',
  },
  resident: {
    label: 'Resident Login',
    pageTitle: 'Resident Smart Portal',
    subtitle: 'Notices, personal service requests, and amenities for your tower & wing.',
    badge: 'Own Tower & Wing',
    scopeNote: 'Private to your assigned tower, wing, and personal service requests only.',
    icon: Home,
    accentBg: 'bg-emerald-50',
    accentText: 'text-emerald-700',
    accentBorder: 'border-emerald-200',
    buttonGradient: 'from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 shadow-emerald-600/20',
    placeholderEmail: 'resident@orion.smartbuilding.edu',
  },
};

function getPortalFromPath(): DbRole {
  const path = window.location.pathname.toLowerCase();
  if (path.includes('manager')) return 'manager';
  if (path.includes('security')) return 'security';
  if (path.includes('resident')) return 'resident';
  return 'admin';
}

export const LoginView: React.FC<LoginViewProps> = ({ onLogin, initialPortal }) => {
  const [portal, setPortal] = useState<DbRole>(initialPortal || getPortalFromPath());
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [schemaMissing, setSchemaMissing] = useState(false);

  const config = PORTAL_CONFIG[portal];
  const PortalIcon = config.icon;
  const demoEnabled = isDemoLoginEnabled();
  const demoCreds = getDemoCredentialsForRole(portal);

  useEffect(() => {
    const targetPath = `/login/${portal}`;
    if (window.location.pathname !== targetPath) {
      window.history.replaceState(null, '', targetPath);
    }
  }, [portal]);

  const handlePortalSwitch = (nextPortal: DbRole) => {
    setPortal(nextPortal);
    setErrorMsg(null);
    setSchemaMissing(false);
  };

  const performLogin = async (loginEmail: string, loginPassword: string, isDemoAttempt = false) => {
    setErrorMsg(null);
    setSchemaMissing(false);
    setSubmitting(true);

    try {
      const result = await signInWithPortal(loginEmail, loginPassword, portal);
      if (result.error || !result.session) {
        if (
          isDemoAttempt &&
          result.error &&
          result.error.toLowerCase().includes('invalid login credentials')
        ) {
          setErrorMsg(
            `Demo account "${loginEmail}" is not yet provisioned in Supabase Auth (or its password does not match VITE_DEMO_${portal.toUpperCase()}_PASSWORD in .env.local). Create this demo user in Supabase Dashboard → Authentication → Users and run supabase/seed_demo_users.sql.`
          );
        } else {
          setErrorMsg(result.error || 'Authentication failed.');
        }
        setSchemaMissing(!!result.schemaMissing);
        return;
      }
      onLogin(result.session);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await performLogin(email, password, false);
  };

  const handleDemoLogin = async () => {
    if (!demoEnabled || !demoCreds) return;
    setEmail(demoCreds.email);
    await performLogin(demoCreds.email, demoCreds.password, true);
  };

  return (
    <div className="min-h-screen bg-[#F4F7F6] text-slate-900 flex flex-col items-center justify-center p-4 relative overflow-hidden font-sans">
      {/* Fresh Architectural Backdrop */}
      <div className="absolute inset-0 z-0 opacity-60 pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-teal-200/50 rounded-full blur-[120px] animate-pulse" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-emerald-200/40 rounded-full blur-[140px]" />
        <div
          className="w-full h-full"
          style={{
            backgroundImage: `radial-gradient(rgba(13, 148, 136, 0.14) 1px, transparent 1px)`,
            backgroundSize: '32px 32px',
          }}
        />
      </div>

      <div className="relative z-10 w-full max-w-4xl space-y-6">
        {/* Top Brand + 4 Role Portal Switcher */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white/90 backdrop-blur-md border border-slate-200 rounded-2xl p-3 shadow-sm">
          <div className="flex items-center space-x-3 px-2">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-teal-600 to-emerald-500 flex items-center justify-center shadow-md shadow-teal-600/20">
              <Box className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="font-display font-extrabold text-lg tracking-wider text-slate-900">ORION</h1>
              <p className="text-[11px] text-teal-700 font-semibold uppercase tracking-wider">
                Building Digital Twin
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200">
            {(Object.keys(PORTAL_CONFIG) as DbRole[]).map((key) => {
              const item = PORTAL_CONFIG[key];
              const TabIcon = item.icon;
              const active = portal === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => handlePortalSwitch(key)}
                  className={`flex items-center justify-center space-x-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                    active
                      ? 'bg-white text-slate-900 shadow-sm border border-slate-200'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <TabIcon className={`w-3.5 h-3.5 ${active ? item.accentText : ''}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Dedicated Login Page Card */}
        <div className="grid grid-cols-1 md:grid-cols-5 glass-panel rounded-2xl border border-slate-200 shadow-xl overflow-hidden">
          {/* Left Panel: Role Identity & Authorization Info */}
          <div className="md:col-span-2 p-6 sm:p-8 border-b md:border-b-0 md:border-r border-slate-200 flex flex-col justify-between bg-slate-50/80">
            <div className="space-y-5">
              <div
                className={`inline-flex items-center space-x-2 px-3 py-1 rounded-full border text-xs font-bold ${config.accentBg} ${config.accentText} ${config.accentBorder}`}
              >
                <PortalIcon className="w-3.5 h-3.5" />
                <span>{config.badge}</span>
              </div>

              <div>
                <h2 className="text-2xl font-extrabold font-display text-slate-900">{config.pageTitle}</h2>
                <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{config.subtitle}</p>
              </div>

              <div className="bg-white rounded-xl p-4 border border-slate-200 space-y-2 shadow-sm">
                <div className="flex items-center space-x-2 text-xs font-bold text-slate-800">
                  <ShieldCheck className="w-4 h-4 text-teal-600" />
                  <span>Database-Enforced Access</span>
                </div>
                <p className="text-[11px] text-slate-600 leading-relaxed">{config.scopeNote}</p>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-200 flex items-center space-x-2 text-[11px] text-slate-500">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Authenticated via Supabase Auth & Row Level Security</span>
            </div>
          </div>

          {/* Right Panel: Supabase Auth Form */}
          <div className="md:col-span-3 p-6 sm:p-8 bg-white flex flex-col justify-center">
            <form onSubmit={handleSubmit} className="space-y-4">
              {errorMsg && (
                <div
                  className={`p-3 rounded-xl border text-xs flex items-start space-x-2.5 ${
                    schemaMissing
                      ? 'bg-amber-50 border-amber-200 text-amber-800'
                      : 'bg-rose-50 border-rose-200 text-rose-800'
                  }`}
                >
                  {schemaMissing ? (
                    <Database className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  )}
                  <div className="leading-relaxed">{errorMsg}</div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-4 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-teal-600 focus:bg-white"
                    placeholder={config.placeholderEmail}
                    autoComplete="email"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  App Login Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-4 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-teal-600 focus:bg-white"
                    placeholder="Enter your app login password"
                    autoComplete="current-password"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className={`w-full py-3 px-4 rounded-xl bg-gradient-to-r text-white font-bold text-sm shadow-lg flex items-center justify-center space-x-2 transition-all duration-200 disabled:opacity-60 disabled:cursor-not-allowed ${config.buttonGradient}`}
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Verifying Credentials & Role...</span>
                  </>
                ) : (
                  <>
                    <span>Sign In to {config.pageTitle}</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

              {demoEnabled && (
                <div className="mt-4 pt-4 border-t border-slate-200 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-full">
                      <FlaskConical className="w-3.5 h-3.5" />
                      <span>Demo login — local testing only</span>
                    </span>
                  </div>

                  {demoCreds ? (
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={handleDemoLogin}
                      className="w-full py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-800 font-semibold text-xs flex items-center justify-between transition-colors disabled:opacity-60"
                    >
                      <span>Sign in as Demo {portal.charAt(0).toUpperCase() + portal.slice(1)}</span>
                      <span className="font-mono text-[11px] text-slate-600">{demoCreds.email}</span>
                    </button>
                  ) : (
                    <p className="text-[11px] text-slate-500">
                      Set <code>VITE_DEMO_{portal.toUpperCase()}_EMAIL</code> and{' '}
                      <code>VITE_DEMO_{portal.toUpperCase()}_PASSWORD</code> in <code>.env.local</code> to enable one-click demo login for this role.
                    </p>
                  )}
                </div>
              )}
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
