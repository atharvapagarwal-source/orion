import React from 'react';
import {
  LayoutDashboard,
  Box,
  Video,
  Flame,
  Zap,
  Users,
  Car,
  MessageSquareWarning,
  Trash2,
  Activity,
  BarChart3,
  Bot,
  Settings,
  Info,
  ChevronRight,
  ShieldCheck,
  User,
  X
} from 'lucide-react';
import type { UserRole, UserSession } from '../../types';

interface SidebarProps {
  activeView: string;
  setActiveView: (view: string) => void;
  session: UserSession;
  setRole: (role: UserRole) => void;
  isOpen: boolean;
  onClose: () => void;
}

const ROLE_ALLOWED_VIEWS: Record<UserRole, string[]> = {
  Administrator: [
    'dashboard', 'digital-twin', 'cctv', 'emergency', 'energy', 'attendance',
    'parking', 'complaints', 'waste', 'maintenance', 'analytics', 'ai-assistant', 'settings', 'about',
  ],
  'Facility Manager': [
    'dashboard', 'digital-twin', 'cctv', 'emergency', 'energy', 'attendance',
    'parking', 'complaints', 'waste', 'maintenance', 'analytics', 'ai-assistant', 'settings', 'about',
  ],
  Security: [
    'dashboard', 'digital-twin', 'cctv', 'emergency', 'attendance', 'parking', 'ai-assistant', 'about',
  ],
  Resident: [
    'dashboard', 'parking', 'complaints', 'waste', 'ai-assistant', 'about',
  ],
};

export const Sidebar: React.FC<SidebarProps> = ({
  activeView,
  setActiveView,
  session,
  setRole,
  isOpen,
  onClose,
}) => {
  const { role } = session;
  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'digital-twin', label: 'Digital Twin', icon: Box },
    { id: 'cctv', label: 'CCTV Monitoring', icon: Video },
    { id: 'emergency', label: 'Fire & Emergency', icon: Flame },
    { id: 'energy', label: 'Electricity & Solar', icon: Zap },
    { id: 'attendance', label: 'Workers Attendance', icon: Users },
    { id: 'parking', label: 'Smart Parking', icon: Car },
    { id: 'complaints', label: 'Complaints', icon: MessageSquareWarning },
    { id: 'waste', label: 'Waste Management', icon: Trash2 },
    { id: 'maintenance', label: 'Predictive Maintenance', icon: Activity },
    { id: 'analytics', label: 'Analytics & Reports', icon: BarChart3 },
    { id: 'ai-assistant', label: 'AI Assistant', icon: Bot },
    { id: 'settings', label: 'Settings', icon: Settings },
    { id: 'about', label: 'About Project', icon: Info },
  ];

  const handleNavClick = (id: string) => {
    setActiveView(id);
    onClose();
  };

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-slate-900/35 backdrop-blur-sm z-40 lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed top-0 left-0 bottom-0 z-50 w-64 bg-white border-r border-slate-200 flex flex-col transition-transform duration-300 ease-in-out lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Header Branding */}
        <div className="p-5 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-teal-600 to-emerald-500 flex items-center justify-center shadow-md shadow-teal-600/20">
              <Box className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="font-display font-bold text-lg tracking-wider text-slate-900 flex items-center gap-1.5">
                ORION
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-teal-50 text-teal-700 font-sans font-semibold border border-teal-200">
                  AI v2.4
                </span>
              </h1>
              <p className="text-[11px] text-slate-500 font-medium">AI Building Digital Twin</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="lg:hidden p-1.5 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation items */}
        <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
          {navItems
            .filter((item) => ROLE_ALLOWED_VIEWS[role].includes(item.id))
            .map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNavClick(item.id)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg font-medium text-sm transition-all duration-150 group ${
                  isActive
                    ? 'bg-teal-50 text-teal-700 border border-teal-200 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
                }`}
              >
                <div className="flex items-center space-x-3">
                  <Icon
                    className={`w-4 h-4 transition-colors ${
                      isActive ? 'text-teal-600' : 'text-slate-400 group-hover:text-slate-700'
                    }`}
                  />
                  <span>{item.label}</span>
                </div>
                {isActive && <ChevronRight className="w-4 h-4 text-teal-600" />}
              </button>
            );
          })}
        </nav>

        {/* Footer Status & User Info */}
        <div className="p-4 border-t border-slate-200 bg-slate-50/80 space-y-3">
          {/* System status */}
          <div className="px-3 py-2 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center space-x-2.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
            <div className="flex items-center space-x-1.5 text-xs text-emerald-700 font-medium">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>All Systems Operational</span>
            </div>
          </div>

          {/* User profile dropdown / info */}
          <div className="pt-1 flex items-center justify-between">
            <div className="flex items-center space-x-2.5">
              <div className="w-8 h-8 rounded-full bg-teal-50 border border-teal-200 flex items-center justify-center text-teal-700 font-bold text-xs">
                <User className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-900 leading-tight">{session.name}</p>
                <p className="text-[10px] text-slate-500">
                  {role} · {session.allowedTowers.length > 1 ? `${session.allowedTowers.length} Towers` : `Tower ${session.selectedTower}`}
                </p>
              </div>
            </div>
            
            {/* Quick role toggle */}
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as UserRole)}
              className="bg-white text-[11px] text-slate-700 border border-slate-200 rounded px-2 py-1 outline-none focus:border-teal-600 cursor-pointer"
            >
              <option value="Administrator">Admin</option>
              <option value="Facility Manager">Manager</option>
              <option value="Security">Security</option>
              <option value="Resident">Resident</option>
            </select>
          </div>
        </div>
      </aside>
    </>
  );
};
