import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { School, Lock, User, Wifi, WifiOff, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useNotification } from '../context/NotificationContext';

export default function LoginPage() {
  const { login, loading } = useAuth();
  const { success, error } = useNotification();
  const navigate = useNavigate();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [formError, setFormError] = useState('');
  const isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!username.trim() || !password) {
      setFormError('Please enter both username and password.');
      return;
    }
    if (!navigator.onLine) {
      setFormError('Initial login requires internet connectivity to verify credentials securely with the server.');
      return;
    }

    try {
      const user = await login(username.trim(), password);
      success(`Welcome back, ${user.fullName}`);
      navigate(user.role === 'ADMIN' ? '/admin/dashboard' : '/teacher/dashboard', { replace: true });
    } catch (err) {
      const msg = err.response?.data?.message || 'Login failed. Check your credentials and server connection.';
      setFormError(msg);
      error(msg);
    }
  };

  const fillDemo = (u, p) => {
    setUsername(u);
    setPassword(p);
    setFormError('');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-brand-900 via-slate-900 to-slate-800 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-3xl shadow-2xl overflow-hidden border border-slate-200">
        <div className="bg-brand-700 px-6 py-7 text-white text-center">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-white/15 flex items-center justify-center mb-3">
            <School className="w-8 h-8" />
          </div>
          <h1 className="text-xl font-bold tracking-tight">GramShiksha Attendance</h1>
          <p className="text-xs text-brand-100 mt-1">
            Automated Attendance System for Rural Schools (SIH25012)
          </p>
          <div className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-black/20">
            {isOnline ? <Wifi className="w-3.5 h-3.5 text-emerald-300" /> : <WifiOff className="w-3.5 h-3.5 text-amber-300" />}
            <span>{isOnline ? 'Server Reachable (Online)' : 'Offline Mode Detected'}</span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {formError && (
            <div className="flex items-start gap-2.5 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{formError}</span>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Username</label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g. admin or ramesh.sharma"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                autoComplete="username"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                autoComplete="current-password"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-60 text-white font-semibold text-sm shadow transition"
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>

          {/* Local Demo Accounts Helper */}
          <div className="pt-3 border-t border-slate-200">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
              Local Demo Credentials
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => fillDemo('admin', 'Admin@123')}
                className="text-left p-2.5 rounded-xl border border-slate-200 hover:border-brand-500 hover:bg-brand-50/50 transition"
              >
                <p className="text-xs font-bold text-slate-800">Admin (Principal)</p>
                <p className="text-[11px] text-slate-500">admin / Admin@123</p>
              </button>
              <button
                type="button"
                onClick={() => fillDemo('ramesh.sharma', 'Teacher@123')}
                className="text-left p-2.5 rounded-xl border border-slate-200 hover:border-brand-500 hover:bg-brand-50/50 transition"
              >
                <p className="text-xs font-bold text-slate-800">Teacher (Class 5 & 8)</p>
                <p className="text-[11px] text-slate-500">ramesh.sharma / Teacher@123</p>
              </button>
            </div>
            <p className="text-[11px] text-slate-500 mt-2.5 leading-relaxed">
              <strong>Offline Note:</strong> Log in once while online to cache class rosters in IndexedDB. Once cached, attendance works offline even across browser restarts.
            </p>
          </div>
        </form>
      </div>
    </div>
  );
}
