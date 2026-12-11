import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  GraduationCap,
  BookOpen,
  CalendarCheck,
  QrCode,
  ClipboardCheck,
  FileBarChart2,
  CalendarDays,
  History,
  UserCog,
  LogOut,
  Wifi,
  WifiOff,
  RefreshCw,
  Menu,
  X,
  AlertTriangle,
  School
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSync } from '../context/SyncContext';

export default function Layout() {
  const { user, isAdmin, logout, sessionExpired } = useAuth();
  const { isOnline, isSyncing, summary, triggerSync } = useSync();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navItems = [
    {
      to: isAdmin ? '/admin/dashboard' : '/teacher/dashboard',
      label: 'Dashboard',
      icon: LayoutDashboard
    },
    { to: '/students', label: 'Students', icon: Users },
    { to: '/classes', label: 'Classes', icon: BookOpen },
    ...(isAdmin ? [{ to: '/teachers', label: 'Teachers', icon: GraduationCap }] : []),
    { to: '/sessions', label: 'Attendance Sessions', icon: CalendarCheck },
    { to: '/reports/daily', label: 'Daily Reports', icon: FileBarChart2 },
    { to: '/reports/monthly', label: 'Monthly Reports', icon: CalendarDays },
    { to: '/reports/student-history', label: 'Student History', icon: History },
    { to: '/profile', label: 'Profile & Offline Sync', icon: UserCog }
  ];

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden no-print"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-slate-900 text-slate-100 flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 no-print ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-brand-600 flex items-center justify-center text-white shadow">
              <School className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-bold text-sm tracking-wide text-white">GramShiksha</h1>
              <p className="text-[11px] text-slate-400">SIH25012 • Rural School</p>
            </div>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1 text-slate-400 hover:text-white"
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-brand-600 text-white shadow-sm'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* Offline Queue Summary Widget in Sidebar */}
        <div className="p-3 m-3 rounded-xl bg-slate-800/80 border border-slate-700/70">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-300 mb-2">
            <span>Offline Sync Queue</span>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                isOnline ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'
              }`}
            >
              {isOnline ? 'ONLINE' : 'OFFLINE'}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-1.5 text-[11px] text-slate-300">
            <div className="bg-slate-900/70 rounded-lg px-2 py-1">
              Pending: <strong className="text-amber-300">{summary.pending}</strong>
            </div>
            <div className="bg-slate-900/70 rounded-lg px-2 py-1">
              Failed: <strong className="text-rose-400">{summary.failed}</strong>
            </div>
            <div className="bg-slate-900/70 rounded-lg px-2 py-1">
              Synced: <strong className="text-emerald-400">{summary.synced}</strong>
            </div>
            <div className="bg-slate-900/70 rounded-lg px-2 py-1">
              Sessions: <strong className="text-sky-300">{summary.pendingSessions}</strong>
            </div>
          </div>
          <button
            type="button"
            disabled={!isOnline || isSyncing}
            onClick={() => triggerSync({ silent: false })}
            className="mt-2.5 w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-500 disabled:opacity-50 text-white text-xs font-semibold transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
            {isSyncing ? 'Syncing...' : 'Sync Now'}
          </button>
        </div>

        <div className="p-3 border-t border-slate-800">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-medium text-rose-300 hover:bg-rose-500/10 hover:text-rose-200 transition"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Navigation Bar */}
        <header className="sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-slate-200 px-4 sm:px-6 py-3 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <p className="text-xs text-slate-500 font-medium hidden sm:block">
                Automated Attendance System for Rural Schools
              </p>
              <h2 className="text-sm sm:text-base font-semibold text-slate-900">
                Welcome, {user?.fullName}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Network Status Indicator */}
            <div
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border ${
                isOnline
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-amber-50 text-amber-800 border-amber-300'
              }`}
            >
              {isOnline ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
              <span>{isOnline ? 'Online' : 'Offline Mode'}</span>
            </div>

            {summary.actionableCount > 0 && (
              <button
                type="button"
                onClick={() => triggerSync({ silent: false })}
                disabled={!isOnline || isSyncing}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-900 border border-amber-300 hover:bg-amber-200 disabled:opacity-60"
                title="Pending offline attendance records waiting to sync"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                <span>{summary.actionableCount} Pending</span>
              </button>
            )}

            <NavLink
              to="/profile"
              className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700"
            >
              <span className="w-2 h-2 rounded-full bg-brand-600" />
              <span>{user?.role}</span>
            </NavLink>
          </div>
        </header>

        {/* Session Expired Warning (preserves offline data) */}
        {sessionExpired && (
          <div className="bg-rose-50 border-b border-rose-200 px-4 sm:px-6 py-2.5 flex items-center justify-between gap-4 no-print">
            <div className="flex items-center gap-2 text-sm text-rose-800">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>
                Your login session expired. Your offline attendance queue is still safely stored in IndexedDB—please sign in again to sync.
              </span>
            </div>
            <button
              onClick={handleLogout}
              className="px-3 py-1 rounded-lg bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 shrink-0"
            >
              Re-login
            </button>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
