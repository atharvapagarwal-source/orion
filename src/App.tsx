import { useEffect, useRef, useState } from 'react';
import { Loader2, Bell, X, ArrowRight } from 'lucide-react';
import type { NotificationItem, UserSession } from './types';
import { mockNotifications } from './data/mockData';
import { supabase } from './lib/supabase';
import { getRouteForRole, loadTrustedUserSession } from './lib/auth';
import { fetchAvailableEnergyDates } from './lib/energyService';
import {
  fetchUserNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
  subscribeToUserNotifications,
} from './lib/notifications';
import { Sidebar, ROLE_ALLOWED_VIEWS } from './components/layout/Sidebar';
import { Header } from './components/layout/Header';
import { OrionBot } from './components/common/OrionBot';

import { LoginView } from './views/LoginView';
import { AdminDashboard } from './views/dashboards/AdminDashboard';
import { ManagerDashboard } from './views/dashboards/ManagerDashboard';
import { SecurityDashboard } from './views/dashboards/SecurityDashboard';
import { ResidentDashboard } from './views/dashboards/ResidentDashboard';

import { DigitalTwinView } from './views/DigitalTwinView';
import { CCTVView } from './views/CCTVView';
import { EmergencyView } from './views/EmergencyView';
import { EnergyView } from './views/EnergyView';
import { AttendanceView } from './views/AttendanceView';
import { ParkingView } from './views/ParkingView';
import { ComplaintsView } from './views/ComplaintsView';
import { WasteView } from './views/WasteView';
import { MaintenanceView } from './views/MaintenanceView';
import { AnalyticsView } from './views/AnalyticsView';
import { SettingsView } from './views/SettingsView';
import { AboutView } from './views/AboutView';

export function App() {
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [session, setSession] = useState<UserSession | null>(null);
  const sessionRef = useRef<UserSession | null>(null);
  sessionRef.current = session;
  const [activeView, setActiveView] = useState<string>('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [toastNotification, setToastNotification] = useState<NotificationItem | null>(null);
  const [focusedRequestId, setFocusedRequestId] = useState<string | null>(null);
  const [selectedDataDate, setSelectedDataDate] = useState<string>('');
  const [availableEnergyDates, setAvailableEnergyDates] = useState<string[]>([]);
  const [energyDatesError, setEnergyDatesError] = useState<string | null>(null);

  const syncRouteToRole = (userSession: UserSession) => {
    const expectedPath = getRouteForRole(userSession.dbRole);
    if (window.location.pathname !== expectedPath) {
      window.history.replaceState(null, '', expectedPath);
    }
  };

  const refreshSession = async () => {
    const { data } = await supabase.auth.getSession();
    if (!data.session?.user) {
      setSession(null);
      return;
    }
    const loaded = await loadTrustedUserSession(data.session.user.id, data.session.user.email);
    if (loaded.session) {
      setSession(loaded.session);
      syncRouteToRole(loaded.session);
    } else {
      await supabase.auth.signOut();
      setSession(null);
    }
  };

  useEffect(() => {
    let active = true;

    const initAuth = async () => {
      try {
        const { data } = await supabase.auth.getSession();
        if (!active) return;

        if (data.session?.user) {
          const loaded = await loadTrustedUserSession(data.session.user.id, data.session.user.email);
          if (active && loaded.session) {
            setSession(loaded.session);
            syncRouteToRole(loaded.session);
            if (active) setAuthLoading(false);
            return;
          } else if (active) {
            await supabase.auth.signOut();
          }
        }
      } catch {
        // Ignore network errors during initial session check
      }

      // Restore read-only demo session if active
      if (active) {
        const raw = sessionStorage.getItem('orion_local_demo_session');
        if (raw) {
          try {
            const parsed = JSON.parse(raw) as UserSession;
            if (parsed?.isLocalDemo) {
              setSession(parsed);
              syncRouteToRole(parsed);
            }
          } catch {
            sessionStorage.removeItem('orion_local_demo_session');
          }
        }
      }

      if (active) setAuthLoading(false);
    };

    initAuth();

    const { data: authListener } = supabase.auth.onAuthStateChange(async (event, authSession) => {
      if (event === 'SIGNED_OUT') {
        sessionStorage.removeItem('orion_local_demo_session');
        setSession(null);
        setActiveView('dashboard');
      } else if (
        (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') &&
        authSession?.user
      ) {
        const loaded = await loadTrustedUserSession(authSession.user.id, authSession.user.email);
        if (active && loaded.session) {
          sessionStorage.removeItem('orion_local_demo_session');
          setSession(loaded.session);
          syncRouteToRole(loaded.session);
        }
      }
    });

    // Guard browser back/forward navigation against unauthorized role paths
    const handlePopState = () => {
      const currentPath = window.location.pathname;
      if (sessionRef.current) {
        const expected = getRouteForRole(sessionRef.current.dbRole);
        if (currentPath !== expected) {
          window.history.replaceState(null, '', expected);
        }
      }
    };
    window.addEventListener('popstate', handlePopState);

    return () => {
      active = false;
      authListener.subscription.unsubscribe();
      window.removeEventListener('popstate', handlePopState);
    };
  }, []);

  // Keep URL strictly locked to the authenticated user's database role
  useEffect(() => {
    if (session) {
      syncRouteToRole(session);
    }
  }, [session?.dbRole]);

  // Initialize shared historical Data Date to the newest nonzero date for the active tower
  const activeTowerBuildingId =
    session?.towers.find((t) => t.code === session.selectedTower)?.building_id ||
    session?.towers[0]?.building_id;

  useEffect(() => {
    let cancelled = false;

    const initDate = async () => {
      if (!session || !activeTowerBuildingId) {
        setAvailableEnergyDates([]);
        setEnergyDatesError(null);
        return;
      }
      setEnergyDatesError(null);
      try {
        const { dates } = await fetchAvailableEnergyDates(
          activeTowerBuildingId,
          !!session.isLocalDemo
        );
        if (!cancelled) {
          setAvailableEnergyDates(dates);
          setSelectedDataDate((prev) => (prev && dates.includes(prev) ? prev : dates[0] || ''));
        }
      } catch (err) {
        if (!cancelled) {
          setAvailableEnergyDates([]);
          setEnergyDatesError(
            err instanceof Error ? err.message : 'Failed to load available energy dates.'
          );
        }
      }
    };

    initDate();
    return () => {
      cancelled = true;
    };
  }, [session?.userId, session?.isLocalDemo, activeTowerBuildingId]);

  // Load persistent notifications & subscribe to Realtime for real authenticated users.
  // Keep local demo notifications strictly separate.
  useEffect(() => {
    if (!session) {
      setNotifications([]);
      setToastNotification(null);
      setFocusedRequestId(null);
      return;
    }

    if (session.isLocalDemo) {
      setNotifications(mockNotifications);
      setToastNotification(null);
      return;
    }

    let cancelled = false;
    setNotifications([]);
    setToastNotification(null);

    fetchUserNotifications(session.userId)
      .then((items) => {
        if (!cancelled) setNotifications(items);
      })
      .catch(() => {
        if (!cancelled) setNotifications([]);
      });

    const unsubscribe = subscribeToUserNotifications(session.userId, (newItem) => {
      if (cancelled) return;
      setNotifications((prev) => {
        if (prev.some((n) => n.id === newItem.id)) return prev;
        return [newItem, ...prev];
      });
      setToastNotification(newItem);
    });

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [session?.userId, session?.isLocalDemo]);

  const handleMarkNotificationRead = async (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
    if (session && !session.isLocalDemo) {
      try {
        await markNotificationAsRead(id, session.userId);
      } catch {
        // Keep UI responsive; DB error is non-fatal here
      }
    }
  };

  const handleMarkAllNotificationsRead = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    if (session && !session.isLocalDemo) {
      try {
        await markAllNotificationsAsRead(session.userId);
      } catch {
        // Non-fatal
      }
    }
  };

  const handleNotificationClick = async (item: NotificationItem) => {
    if (!item.read) {
      await handleMarkNotificationRead(item.id);
    }
    setToastNotification((curr) => (curr?.id === item.id ? null : curr));

    if (item.towerId && session) {
      const targetTower = session.towers.find((t) => t.id === item.towerId);
      if (targetTower) {
        handleSelectTower(targetTower.code);
      }
    }

    if (item.serviceRequestId) {
      setFocusedRequestId(item.serviceRequestId);
      setActiveView('complaints');
    } else if (item.module.toLowerCase().includes('complaint')) {
      setActiveView('complaints');
    }
  };

  const handleLogout = async () => {
    sessionStorage.removeItem('orion_local_demo_session');
    try {
      await supabase.auth.signOut();
    } catch {
      // Ignore network errors when signing out of offline demo mode
    }
    setSession(null);
    setNotifications([]);
    setToastNotification(null);
    setFocusedRequestId(null);
    setActiveView('dashboard');
    window.history.replaceState(null, '', '/login/admin');
  };

  const handleSelectTower = (towerCode: string) => {
    setSession((prev) => {
      if (!prev) return prev;
      const matched = prev.towers.find((t) => t.code === towerCode);
      if (!matched) return prev;
      return {
        ...prev,
        selectedTower: matched.code,
        selectedTowerId: matched.id,
      };
    });
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#F4F7F6] flex flex-col items-center justify-center gap-3 text-slate-600 font-sans">
        <Loader2 className="w-8 h-8 text-teal-600 animate-spin" />
        <p className="text-xs font-medium">Verifying session & role permissions...</p>
      </div>
    );
  }

  if (!session) {
    return (
      <LoginView
        onLogin={(newSession) => {
          if (newSession.isLocalDemo) {
            sessionStorage.setItem('orion_local_demo_session', JSON.stringify(newSession));
          } else {
            sessionStorage.removeItem('orion_local_demo_session');
          }
          setSession(newSession);
          setActiveView('dashboard');
          syncRouteToRole(newSession);
        }}
      />
    );
  }

  const allowedViews = ROLE_ALLOWED_VIEWS[session.role];
  const safeActiveView = allowedViews.includes(activeView) ? activeView : 'dashboard';

  const renderRoleDashboard = () => {
    switch (session.dbRole) {
      case 'admin':
        return (
          <AdminDashboard
            session={session}
            onSelectTower={handleSelectTower}
            onNavigate={(view) => setActiveView(view)}
            onRefreshSession={refreshSession}
            selectedDate={selectedDataDate}
            availableDates={availableEnergyDates}
            datesError={energyDatesError}
            onDateChange={setSelectedDataDate}
          />
        );
      case 'manager':
        return (
          <ManagerDashboard
            session={session}
            onSelectTower={handleSelectTower}
            onNavigate={(view) => setActiveView(view)}
            selectedDate={selectedDataDate}
            availableDates={availableEnergyDates}
            datesError={energyDatesError}
            onDateChange={setSelectedDataDate}
          />
        );
      case 'security':
        return (
          <SecurityDashboard
            session={session}
            onSelectTower={handleSelectTower}
            onNavigate={(view) => setActiveView(view)}
            selectedDate={selectedDataDate}
            availableDates={availableEnergyDates}
            datesError={energyDatesError}
            onDateChange={setSelectedDataDate}
          />
        );
      case 'resident':
      default:
        return (
          <ResidentDashboard
            session={session}
            onNavigate={(view) => setActiveView(view)}
          />
        );
    }
  };

  const renderActiveView = () => {
    switch (safeActiveView) {
      case 'dashboard':
        return renderRoleDashboard();
      case 'digital-twin':
        return <DigitalTwinView />;
      case 'cctv':
        return <CCTVView session={session} />;
      case 'emergency':
        return <EmergencyView />;
      case 'energy':
        return (
          <EnergyView
            session={session}
            selectedDate={selectedDataDate}
            availableDates={availableEnergyDates}
            datesError={energyDatesError}
            onDateChange={setSelectedDataDate}
          />
        );
      case 'attendance':
        return <AttendanceView />;
      case 'parking':
        return <ParkingView />;
      case 'complaints':
        return <ComplaintsView session={session} focusedRequestId={focusedRequestId} />;
      case 'waste':
        return <WasteView />;
      case 'maintenance':
        return <MaintenanceView session={session} />;
      case 'analytics':
        return (
          <AnalyticsView
            session={session}
            selectedDate={selectedDataDate}
            availableDates={availableEnergyDates}
            datesError={energyDatesError}
            onDateChange={setSelectedDataDate}
          />
        );
      case 'ai-assistant':
        return (
          <div className="glass-panel p-8 rounded-2xl border border-slate-200 text-center space-y-4">
            <h2 className="text-xl font-bold font-display text-slate-900">ORION AI Assistant Portal</h2>
            <p className="text-xs text-slate-600 max-w-lg mx-auto">
              Click the floating <strong className="text-teal-600">"ORION AI"</strong> button in the bottom-right corner to open the interactive copilot window.
            </p>
          </div>
        );
      case 'settings':
        return <SettingsView />;
      case 'about':
        return <AboutView />;
      default:
        return renderRoleDashboard();
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F7F6] text-slate-900 flex font-sans">
      {/* Sidebar Navigation */}
      <Sidebar
        activeView={safeActiveView}
        setActiveView={setActiveView}
        session={session}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col lg:pl-64 min-w-0">
        <Header
          onMenuToggle={() => setIsSidebarOpen(true)}
          activeView={safeActiveView}
          session={session}
          onSelectTower={handleSelectTower}
          notifications={notifications}
          onMarkNotificationRead={handleMarkNotificationRead}
          onNotificationClick={handleNotificationClick}
          onMarkAllNotificationsRead={handleMarkAllNotificationsRead}
          onLogout={handleLogout}
        />

        <main className="flex-1 p-4 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
          {renderActiveView()}
        </main>
      </div>

      {/* Live In-App Complaint Notification Popup */}
      {toastNotification && !session.isLocalDemo && (
        <div className="fixed top-20 right-4 sm:right-6 z-50 w-80 sm:w-96 bg-white border border-teal-300 rounded-2xl shadow-2xl p-4 space-y-2.5 animate-fade-in">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-700">
                <Bell className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-900">{toastNotification.title}</h4>
                <span className="text-[10px] font-mono text-slate-400">{toastNotification.timestamp}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setToastNotification(null)}
              className="text-slate-400 hover:text-slate-700 p-1"
              aria-label="Dismiss notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">{toastNotification.description}</p>
          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => handleNotificationClick(toastNotification)}
              className="px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold inline-flex items-center gap-1"
            >
              <span>Open Complaint</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Floating ORION AI Assistant Widget */}
      <OrionBot userName={session.name} />
    </div>
  );
}

export default App;
