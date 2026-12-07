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
  CheckCircle2,
  Layers,
  KeyRound,
} from 'lucide-react';
import type { UserRole, UserSession } from '../types';
import { createSessionForRole, mockTowers } from '../data/mockData';

interface LoginViewProps {
  onLogin: (session: UserSession) => void;
}

type PortalKey = 'admin' | 'manager' | 'security' | 'resident';

const PORTAL_CONFIG: Record<
  PortalKey,
  {
    role: UserRole;
    label: string;
    pageTitle: string;
    subtitle: string;
    badge: string;
    icon: React.ElementType;
    accentBg: string;
    accentText: string;
    accentBorder: string;
    buttonGradient: string;
    defaultEmail: string;
  }
> = {
  admin: {
    role: 'Administrator',
    label: 'Admin Login',
    pageTitle: 'Owner & Admin Portal',
    subtitle: 'Full portfolio command across all building clusters and towers',
    badge: 'Portfolio Owner',
    icon: Crown,
    accentBg: 'bg-teal-50',
    accentText: 'text-teal-700',
    accentBorder: 'border-teal-200',
    buttonGradient: 'from-teal-600 to-emerald-600 hover:from-teal-500 hover:to-emerald-500 shadow-teal-600/20',
    defaultEmail: 'owner@orion.smartbuilding.edu',
  },
  manager: {
    role: 'Facility Manager',
    label: 'Manager Login',
    pageTitle: 'Cluster Manager Portal',
    subtitle: 'Manage operations, energy, and maintenance for your assigned cluster',
    badge: 'Cluster Operations',
    icon: Building2,
    accentBg: 'bg-indigo-50',
    accentText: 'text-indigo-700',
    accentBorder: 'border-indigo-200',
    buttonGradient: 'from-indigo-600 to-teal-600 hover:from-indigo-500 hover:to-teal-500 shadow-indigo-600/20',
    defaultEmail: 'manager.a@orion.smartbuilding.edu',
  },
  security: {
    role: 'Security',
    label: 'Security Login',
    pageTitle: 'Tower Security Desk',
    subtitle: 'Restricted single-tower surveillance, gate access, and emergency dispatch',
    badge: 'Single-Tower Access',
    icon: ShieldAlert,
    accentBg: 'bg-amber-50',
    accentText: 'text-amber-700',
    accentBorder: 'border-amber-200',
    buttonGradient: 'from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 shadow-amber-600/20',
    defaultEmail: 'security.a1@orion.smartbuilding.edu',
  },
  resident: {
    role: 'Resident',
    label: 'Resident Login',
    pageTitle: 'Resident Smart Portal',
    subtitle: 'Personal apartment telemetry, parking, and service requests',
    badge: 'Unit & Tower Resident',
    icon: Home,
    accentBg: 'bg-emerald-50',
    accentText: 'text-emerald-700',
    accentBorder: 'border-emerald-200',
    buttonGradient: 'from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 shadow-emerald-600/20',
    defaultEmail: 'resident.a1-302@orion.smartbuilding.edu',
  },
};

function getInitialPortal(): PortalKey {
  const hash = window.location.hash.toLowerCase();
  if (hash.includes('manager')) return 'manager';
  if (hash.includes('security')) return 'security';
  if (hash.includes('resident')) return 'resident';
  return 'admin';
}

export const LoginView: React.FC<LoginViewProps> = ({ onLogin }) => {
  const [portal, setPortal] = useState<PortalKey>(getInitialPortal);
  const [cluster, setCluster] = useState<'A' | 'B'>('A');
  const [selectedTower, setSelectedTower] = useState<string>('A1');
  const [unitNumber, setUnitNumber] = useState<string>('A1-302');
  const [badgeId, setBadgeId] = useState<string>('SEC-A1-04');
  const [email, setEmail] = useState<string>(PORTAL_CONFIG[getInitialPortal()].defaultEmail);
  const [password, setPassword] = useState<string>('••••••••••••');
  const [rememberMe, setRememberMe] = useState<boolean>(true);

  const config = PORTAL_CONFIG[portal];
  const PortalIcon = config.icon;

  useEffect(() => {
    window.location.hash = `login/${portal}`;
  }, [portal]);

  const handlePortalSwitch = (nextPortal: PortalKey) => {
    setPortal(nextPortal);
    if (nextPortal === 'admin') {
      setEmail(PORTAL_CONFIG.admin.defaultEmail);
    } else if (nextPortal === 'manager') {
      setEmail(`manager.${cluster.toLowerCase()}@orion.smartbuilding.edu`);
    } else if (nextPortal === 'security') {
      setEmail(`security.${selectedTower.toLowerCase()}@orion.smartbuilding.edu`);
      setBadgeId(`SEC-${selectedTower}-04`);
    } else {
      const defaultUnit = `${selectedTower}-302`;
      setUnitNumber(defaultUnit);
      setEmail(`resident.${defaultUnit.toLowerCase()}@orion.smartbuilding.edu`);
    }
  };

  const handleClusterChange = (nextCluster: 'A' | 'B') => {
    setCluster(nextCluster);
    if (portal === 'manager') {
      setEmail(`manager.${nextCluster.toLowerCase()}@orion.smartbuilding.edu`);
    }
  };

  const handleTowerChange = (towerId: string) => {
    setSelectedTower(towerId);
    if (portal === 'security') {
      setEmail(`security.${towerId.toLowerCase()}@orion.smartbuilding.edu`);
      setBadgeId(`SEC-${towerId}-04`);
    } else if (portal === 'resident') {
      const nextUnit = `${towerId}-302`;
      setUnitNumber(nextUnit);
      setEmail(`resident.${nextUnit.toLowerCase()}@orion.smartbuilding.edu`);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const session = createSessionForRole(config.role, {
      cluster,
      towerId: selectedTower,
      unitNumber,
      email,
    });
    onLogin(session);
  };

  const clusterTowers = mockTowers.filter((t) => t.cluster === cluster);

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
        {/* Top Brand + Portal Switcher Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white/90 backdrop-blur-md border border-slate-200 rounded-2xl p-3 shadow-sm">
          <div className="flex items-center space-x-3 px-2">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-teal-600 to-emerald-500 flex items-center justify-center shadow-md shadow-teal-600/20">
              <Box className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="font-display font-extrabold text-lg tracking-wider text-slate-900">ORION</h1>
              <p className="text-[11px] text-teal-700 font-semibold uppercase tracking-wider">
                Multi-Tower Digital Twin
              </p>
            </div>
          </div>

          {/* 4 Dedicated Login Page Tabs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200">
            {(Object.keys(PORTAL_CONFIG) as PortalKey[]).map((key) => {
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
          {/* Left Panel: Role Identity & Access Scope */}
          <div className={`md:col-span-2 p-6 sm:p-8 border-b md:border-b-0 md:border-r border-slate-200 flex flex-col justify-between bg-slate-50/80`}>
            <div className="space-y-5">
              <div className={`inline-flex items-center space-x-2 px-3 py-1 rounded-full border text-xs font-bold ${config.accentBg} ${config.accentText} ${config.accentBorder}`}>
                <PortalIcon className="w-3.5 h-3.5" />
                <span>{config.badge}</span>
              </div>

              <div>
                <h2 className="text-2xl font-extrabold font-display text-slate-900">{config.pageTitle}</h2>
                <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{config.subtitle}</p>
              </div>

              {/* Dynamic Access Scope Card */}
              <div className="bg-white rounded-xl p-4 border border-slate-200 space-y-3 shadow-sm">
                <div className="flex items-center space-x-2 text-xs font-bold text-slate-800">
                  <Layers className="w-4 h-4 text-teal-600" />
                  <span>Granted Tower Access</span>
                </div>

                {portal === 'admin' && (
                  <div className="space-y-2">
                    <p className="text-[11px] text-slate-500">
                      As Owner/Admin, you have full control across every cluster and tower:
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {mockTowers.map((t) => (
                        <span
                          key={t.id}
                          className="px-2 py-0.5 rounded-md bg-teal-50 text-teal-700 border border-teal-200 text-[11px] font-mono font-bold"
                        >
                          {t.id}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {portal === 'manager' && (
                  <div className="space-y-2">
                    <p className="text-[11px] text-slate-500">
                      Cluster <strong className="text-slate-800">{cluster}</strong> manager access covers:
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {clusterTowers.map((t) => (
                        <span
                          key={t.id}
                          className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200 text-[11px] font-mono font-bold"
                        >
                          {t.id}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {portal === 'security' && (
                  <div className="space-y-2">
                    <p className="text-[11px] text-slate-500">
                      Restricted to your assigned tower post only:
                    </p>
                    <div className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-md bg-amber-50 text-amber-700 border border-amber-200 text-xs font-mono font-bold">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Tower {selectedTower} Only</span>
                    </div>
                  </div>
                )}

                {portal === 'resident' && (
                  <div className="space-y-2">
                    <p className="text-[11px] text-slate-500">
                      Personal smart-home & tower resident scope:
                    </p>
                    <div className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-mono font-bold">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Tower {selectedTower} · Unit {unitNumber}</span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-200 flex items-center space-x-2 text-[11px] text-slate-500">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Role-scoped RBAC & 256-bit TLS session</span>
            </div>
          </div>

          {/* Right Panel: Role-Specific Login Form */}
          <div className="md:col-span-3 p-6 sm:p-8 bg-white">
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Role-Specific Scope Selectors */}
              {portal === 'manager' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Assigned Cluster
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {(['A', 'B'] as const).map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => handleClusterChange(c)}
                        className={`py-2 px-3 rounded-xl text-xs font-semibold border text-left transition-all ${
                          cluster === c
                            ? 'bg-indigo-50 border-indigo-400 text-indigo-800'
                            : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        <div>Cluster {c}</div>
                        <div className="text-[10px] opacity-75 font-mono">
                          {c === 'A' ? 'Towers A1, A2, A3' : 'Towers B1, B2'}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {(portal === 'security' || portal === 'resident') && (
                <div className={`grid ${portal === 'resident' ? 'grid-cols-2' : 'grid-cols-1'} gap-3`}>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      {portal === 'security' ? 'Assigned Tower Post' : 'Your Tower'}
                    </label>
                    <select
                      value={selectedTower}
                      onChange={(e) => handleTowerChange(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs text-slate-900 font-medium focus:outline-none focus:border-teal-600 focus:bg-white"
                    >
                      {mockTowers.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name} ({t.id})
                        </option>
                      ))}
                    </select>
                  </div>

                  {portal === 'resident' && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Apartment / Unit
                      </label>
                      <select
                        value={unitNumber}
                        onChange={(e) => {
                          setUnitNumber(e.target.value);
                          setEmail(`resident.${e.target.value.toLowerCase()}@orion.smartbuilding.edu`);
                        }}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs text-slate-900 font-medium focus:outline-none focus:border-teal-600 focus:bg-white"
                      >
                        <option value={`${selectedTower}-104`}>{selectedTower}-104 (Floor 1)</option>
                        <option value={`${selectedTower}-208`}>{selectedTower}-208 (Floor 2)</option>
                        <option value={`${selectedTower}-302`}>{selectedTower}-302 (Floor 3)</option>
                        <option value={`${selectedTower}-405`}>{selectedTower}-405 (Floor 4)</option>
                      </select>
                    </div>
                  )}
                </div>
              )}

              {portal === 'security' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Security Badge / Guard ID
                  </label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <input
                      type="text"
                      required
                      value={badgeId}
                      onChange={(e) => setBadgeId(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-4 py-2.5 text-xs text-slate-900 font-mono focus:outline-none focus:border-teal-600 focus:bg-white"
                    />
                  </div>
                </div>
              )}

              {/* Email Field */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {config.role} Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-4 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-teal-600 focus:bg-white"
                    placeholder="name@orion.smartbuilding.edu"
                  />
                </div>
              </div>

              {/* Password Field */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-4 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-teal-600 focus:bg-white"
                  />
                </div>
              </div>

              {/* Options */}
              <div className="flex items-center justify-between text-xs pt-1">
                <label className="flex items-center space-x-2 text-slate-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="rounded border-slate-300 bg-white text-teal-600 focus:ring-teal-500"
                  />
                  <span>Remember Session</span>
                </label>
                <a href="#forgot" onClick={(e) => e.preventDefault()} className="text-teal-700 hover:underline font-medium">
                  Forgot Password?
                </a>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                className={`w-full py-3 px-4 rounded-xl bg-gradient-to-r text-white font-bold text-sm shadow-lg flex items-center justify-center space-x-2 transition-all duration-200 hover:scale-[1.01] ${config.buttonGradient}`}
              >
                <span>Sign In to {config.pageTitle}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
