import { useState } from 'react';
import type { UserRole, NotificationItem, UserSession } from './types';
import { mockNotifications, createSessionForRole } from './data/mockData';
import { Sidebar } from './components/layout/Sidebar';
import { Header } from './components/layout/Header';
import { OrionBot } from './components/common/OrionBot';

import { LoginView } from './views/LoginView';
import { DashboardView } from './views/DashboardView';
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
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [session, setSession] = useState<UserSession>(() => createSessionForRole('Administrator'));
  const [activeView, setActiveView] = useState<string>('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>(mockNotifications);

  const handleMarkNotificationRead = (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    setActiveView('dashboard');
  };

  const handleRoleSwitch = (nextRole: UserRole) => {
    setSession(createSessionForRole(nextRole));
    setActiveView('dashboard');
  };

  const handleSelectTower = (towerId: string) => {
    setSession((prev) =>
      prev.allowedTowers.includes(towerId) ? { ...prev, selectedTower: towerId } : prev
    );
  };

  if (!isAuthenticated) {
    return (
      <LoginView
        onLogin={(newSession) => {
          setSession(newSession);
          setActiveView('dashboard');
          setIsAuthenticated(true);
        }}
      />
    );
  }

  const renderActiveView = () => {
    switch (activeView) {
      case 'dashboard':
        return (
          <DashboardView
            onNavigate={(view) => setActiveView(view)}
            session={session}
            onSelectTower={handleSelectTower}
          />
        );
      case 'digital-twin':
        return <DigitalTwinView />;
      case 'cctv':
        return <CCTVView />;
      case 'emergency':
        return <EmergencyView />;
      case 'energy':
        return <EnergyView />;
      case 'attendance':
        return <AttendanceView />;
      case 'parking':
        return <ParkingView />;
      case 'complaints':
        return <ComplaintsView />;
      case 'waste':
        return <WasteView />;
      case 'maintenance':
        return <MaintenanceView />;
      case 'analytics':
        return <AnalyticsView />;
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
        return (
          <DashboardView
            onNavigate={(view) => setActiveView(view)}
            session={session}
            onSelectTower={handleSelectTower}
          />
        );
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F7F6] text-slate-900 flex font-sans">
      {/* Sidebar Navigation */}
      <Sidebar
        activeView={activeView}
        setActiveView={setActiveView}
        session={session}
        setRole={handleRoleSwitch}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col lg:pl-64 min-w-0">
        <Header
          onMenuToggle={() => setIsSidebarOpen(true)}
          activeView={activeView}
          session={session}
          onSelectTower={handleSelectTower}
          notifications={notifications}
          onMarkNotificationRead={handleMarkNotificationRead}
          onLogout={handleLogout}
        />

        <main className="flex-1 p-4 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
          {renderActiveView()}
        </main>
      </div>

      {/* Floating ORION AI Assistant Widget */}
      <OrionBot />
    </div>
  );
}

export default App;
