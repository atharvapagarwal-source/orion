import React, { useState, useEffect } from 'react';
import {
  Menu,
  Bell,
  Search,
  LogOut,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Info,
  X,
  Building2,
  Lock
} from 'lucide-react';
import type { NotificationItem, UserSession } from '../../types';

interface HeaderProps {
  onMenuToggle: () => void;
  activeView: string;
  session: UserSession;
  onSelectTower: (towerId: string) => void;
  notifications: NotificationItem[];
  onMarkNotificationRead: (id: string) => void;
  onNotificationClick?: (item: NotificationItem) => void;
  onMarkAllNotificationsRead?: () => void;
  onLogout: () => void;
}

const viewTitles: Record<string, { title: string; subtitle: string }> = {
  dashboard: { title: 'Operations Dashboard', subtitle: "Here's the current operational overview for your assigned scope." },
  'digital-twin': { title: '3D Building Digital Twin', subtitle: 'Real-time 3D telemetry, floor isolation, and structural diagnostics.' },
  cctv: { title: 'CCTV Computer Vision Monitoring', subtitle: 'AI-driven object detection powered by COCO-pretrained neural networks.' },
  emergency: { title: 'Fire & Emergency Safety System', subtitle: 'Sensors, suppression equipment audit, and emergency compliance.' },
  energy: { title: 'Electricity & Solar Energy Management', subtitle: 'Smart grid usage, solar yield analytics, and ML demand forecasts.' },
  attendance: { title: 'Workers Attendance & Roster', subtitle: 'Workforce deployment, access control logs, and attendance metrics.' },
  parking: { title: 'Smart Parking Management', subtitle: '100-slot automated parking grid telemetry and vehicle activity.' },
  complaints: { title: 'Complaints & Service Tickets', subtitle: 'Facility ticketing system with AI category & priority auto-classification.' },
  waste: { title: 'Smart Waste Management', subtitle: 'Ultrasonic bin level monitoring & AI waste classification model.' },
  maintenance: { title: 'AI Predictive Maintenance Engine', subtitle: 'Vibration & thermal diagnostic predictive failure forecasting.' },
  analytics: { title: 'Analytics & Multi-Module Reports', subtitle: 'Historical trends, comparative analytics, and PDF/CSV report exports.' },
  'ai-assistant': { title: 'ORION AI Building Assistant', subtitle: 'Interactive natural language interface connected to building telemetry.' },
  settings: { title: 'System Settings & Data Sources', subtitle: 'Dataset citations, sensor configurations, and API connections.' },
  about: { title: 'About Engineering Project', subtitle: 'Architecture diagram, project objectives, and evaluation details.' },
};

export const Header: React.FC<HeaderProps> = ({
  onMenuToggle,
  activeView,
  session,
  onSelectTower,
  notifications,
  onMarkNotificationRead,
  onNotificationClick,
  onMarkAllNotificationsRead,
  onLogout,
}) => {
  const [showNotifications, setShowNotifications] = useState(false);
  const [lastUpdatedSec, setLastUpdatedSec] = useState(12);
  const [searchQuery, setSearchQuery] = useState('');

  const unreadCount = notifications.filter((n) => !n.read).length;
  const baseInfo = viewTitles[activeView] || { title: 'ORION Dashboard', subtitle: 'Building Digital Twin Platform' };
  const currentInfo =
    activeView === 'dashboard'
      ? {
          title: `Welcome, ${session.name}`,
          subtitle: `${session.role} Portal · ${session.towers.length > 0 ? `Active Tower: ${session.selectedTower}` : 'No Tower Assigned'}`,
        }
      : baseInfo;

  useEffect(() => {
    const timer = setInterval(() => {
      setLastUpdatedSec((prev) => (prev >= 60 ? 2 : prev + 1));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <header className="sticky top-0 z-30 bg-white/85 backdrop-blur-md border-b border-slate-200 px-4 lg:px-8 py-3.5 flex items-center justify-between">
      {/* Left section */}
      <div className="flex items-center space-x-3">
        <button
          onClick={onMenuToggle}
          className="lg:hidden p-2 rounded-lg bg-slate-100 text-slate-600 hover:text-slate-900 hover:bg-slate-200 transition-colors"
          aria-label="Open Navigation"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div>
          <h2 className="text-lg lg:text-xl font-bold font-display text-slate-900 leading-tight">
            {currentInfo.title}
          </h2>
          <p className="text-xs text-slate-500 hidden sm:block">
            {currentInfo.subtitle}
          </p>
        </div>
      </div>

      {/* Right section */}
      <div className="flex items-center space-x-3 lg:space-x-4">
        {session.isLocalDemo && (
          <div className="hidden sm:flex items-center px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-[11px] font-bold text-amber-800">
            DEMO · Read-Only
          </div>
        )}

        {/* Tower Scope Switcher / Badge */}
        {session.towers.length > 1 ? (
          <div className="flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs">
            <Building2 className="w-3.5 h-3.5 text-teal-600 shrink-0" />
            <select
              value={session.selectedTower}
              onChange={(e) => onSelectTower(e.target.value)}
              aria-label="Active Tower"
              className="bg-transparent text-slate-800 font-semibold outline-none cursor-pointer"
            >
              {session.towers.map((t) => (
                <option key={t.id} value={t.code}>
                  Tower {t.code}
                </option>
              ))}
            </select>
          </div>
        ) : session.towers.length === 1 ? (
          <div className="flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-xs font-semibold text-amber-800">
            <Lock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
            <span>
              Tower {session.selectedTower}
              {session.unitNumber ? ` · ${session.unitNumber}` : ' Only'}
            </span>
          </div>
        ) : (
          <div className="flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-600">
            <Lock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            <span>No Tower Assigned</span>
          </div>
        )}

        {/* Live Simulation Ticker */}
        <div className="hidden md:flex items-center space-x-2 px-3 py-1.5 rounded-full bg-teal-50/70 border border-teal-200/80 text-xs text-teal-800">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <RefreshCw className="w-3 h-3 text-teal-600 animate-spin" style={{ animationDuration: '6s' }} />
          <span className="font-mono text-[11px] text-teal-800">Updated {lastUpdatedSec}s ago</span>
        </div>

        {/* Global Search Bar */}
        <div className="relative hidden xl:block w-56">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search telemetry..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:border-teal-600 focus:bg-white"
          />
        </div>

        {/* Notifications Bell */}
        <div className="relative">
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="p-2 rounded-lg bg-slate-100 border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-200/70 transition-colors relative"
            aria-label="Notifications"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center animate-pulse">
                {unreadCount}
              </span>
            )}
          </button>

          {/* Notifications Dropdown */}
          {showNotifications && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white border border-slate-200 rounded-xl shadow-xl z-50 overflow-hidden">
              <div className="p-3.5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
                <div className="flex items-center space-x-2">
                  <h4 className="text-sm font-semibold text-slate-900">Notifications</h4>
                  <span className="px-2 py-0.5 rounded-full bg-teal-50 text-teal-700 border border-teal-200 text-xs font-bold">
                    {unreadCount} new
                  </span>
                </div>
                <div className="flex items-center space-x-2">
                  {unreadCount > 0 && onMarkAllNotificationsRead && (
                    <button
                      type="button"
                      onClick={onMarkAllNotificationsRead}
                      className="text-[11px] font-semibold text-teal-700 hover:underline"
                    >
                      Mark all read
                    </button>
                  )}
                  <button
                    onClick={() => setShowNotifications(false)}
                    className="text-slate-400 hover:text-slate-700"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                {notifications.length === 0 ? (
                  <p className="p-4 text-xs text-slate-500 text-center">No notifications</p>
                ) : (
                  notifications.map((item) => (
                    <div
                      key={item.id}
                      onClick={() => {
                        if (onNotificationClick) {
                          onNotificationClick(item);
                          setShowNotifications(false);
                        } else {
                          onMarkNotificationRead(item.id);
                        }
                      }}
                      className={`p-3 text-xs flex items-start space-x-3 cursor-pointer hover:bg-slate-50 transition-colors ${
                        !item.read ? 'bg-teal-50/40' : ''
                      }`}
                    >
                      <div className="mt-0.5">
                        {item.severity === 'warning' && <AlertTriangle className="w-4 h-4 text-amber-500" />}
                        {item.severity === 'danger' && <AlertTriangle className="w-4 h-4 text-rose-500" />}
                        {item.severity === 'success' && <CheckCircle2 className="w-4 h-4 text-emerald-500" />}
                        {item.severity === 'info' && <Info className="w-4 h-4 text-teal-600" />}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <h5 className="font-semibold text-slate-900">{item.title}</h5>
                          <span className="text-[10px] text-slate-400">{item.timestamp}</span>
                        </div>
                        <p className="text-slate-600 mt-0.5">{item.description}</p>
                        <span className="inline-block mt-1 text-[10px] text-teal-700 bg-teal-50 px-1.5 py-0.5 rounded border border-teal-200">
                          {item.module}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Logout button */}
        <button
          onClick={onLogout}
          className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-600 hover:bg-rose-100 text-xs font-semibold transition-colors"
          title="Sign Out"
        >
          <LogOut className="w-4 h-4" />
          <span className="hidden sm:inline">Logout</span>
        </button>
      </div>
    </header>
  );
};
