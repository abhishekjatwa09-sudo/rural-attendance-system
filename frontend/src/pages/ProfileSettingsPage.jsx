import { useEffect, useState } from 'react';
import { RefreshCw, Trash2, Database, ShieldAlert, Save, KeyRound } from 'lucide-react';
import axiosClient from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';
import { useSync } from '../context/SyncContext';
import { useNotification } from '../context/NotificationContext';
import { clearSyncedQueueItems, getAllAttendanceQueue } from '../offline/db';

export default function ProfileSettingsPage() {
  const { user, updateLocalUser } = useAuth();
  const { isOnline, isSyncing, summary, triggerSync, refreshOfflineRoster, refreshSummary } = useSync();
  const { success, error } = useNotification();

  const [profileForm, setProfileForm] = useState({
    fullName: user?.fullName || '',
    email: user?.email || '',
    phone: user?.phone || ''
  });
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '' });
  const [queueItems, setQueueItems] = useState([]);

  const loadQueue = async () => {
    const items = await getAllAttendanceQueue();
    setQueueItems(items.sort((a, b) => (b.clientCreatedAt || '').localeCompare(a.clientCreatedAt || '')));
  };

  useEffect(() => {
    loadQueue();
  }, [summary]);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    try {
      const res = await axiosClient.put('/auth/profile', profileForm);
      updateLocalUser(res.data);
      success('Profile updated successfully');
    } catch (err) {
      error(err.response?.data?.message || 'Failed to update profile');
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    try {
      await axiosClient.post('/auth/change-password', pwForm);
      setPwForm({ currentPassword: '', newPassword: '' });
      success('Password changed successfully');
    } catch (err) {
      error(err.response?.data?.message || 'Failed to change password');
    }
  };

  const handleClearSynced = async () => {
    await clearSyncedQueueItems();
    await refreshSummary();
    await loadQueue();
    success('Cleared already-synced items from local IndexedDB history.');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Profile, Offline Sync & Settings</h1>
        <p className="text-sm text-slate-600">Manage account details, inspect IndexedDB offline queue, and review offline/QR limitations.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Profile Form */}
        <form onSubmit={handleProfileSave} className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-4">
          <h2 className="font-bold text-slate-900">Account Information ({user?.role})</h2>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Full Name</label>
            <input
              type="text"
              required
              value={profileForm.fullName}
              onChange={(e) => setProfileForm({ ...profileForm, fullName: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Email</label>
            <input
              type="email"
              required
              value={profileForm.email}
              onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          {user?.teacherId && (
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Phone Number</label>
              <input
                type="text"
                value={profileForm.phone}
                onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          )}
          <button
            type="submit"
            disabled={!isOnline}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white text-sm font-semibold"
          >
            <Save className="w-4 h-4" /> Save Profile
          </button>
        </form>

        {/* Change Password Form */}
        <form onSubmit={handlePasswordChange} className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-4">
          <h2 className="font-bold text-slate-900 flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-brand-600" /> Security & Password
          </h2>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Current Password</label>
            <input
              type="password"
              required
              value={pwForm.currentPassword}
              onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">New Password (min 6 chars)</label>
            <input
              type="password"
              required
              minLength={6}
              value={pwForm.newPassword}
              onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={!isOnline}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-sm font-semibold"
          >
            Update Password
          </button>
        </form>
      </div>

      {/* Offline Queue Inspector */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-bold text-slate-900">IndexedDB Offline Attendance Queue</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Last Roster Cache: {summary.lastRosterSyncAt ? new Date(summary.lastRosterSyncAt).toLocaleString() : 'Not cached yet'} •
              Last Sync: {summary.lastAttendanceSyncAt ? new Date(summary.lastAttendanceSyncAt).toLocaleString() : 'Never'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={!isOnline}
              onClick={() => refreshOfflineRoster({ silent: false })}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold hover:bg-slate-50 disabled:opacity-50"
            >
              <Database className="w-3.5 h-3.5" /> Refresh Cache
            </button>
            <button
              type="button"
              onClick={handleClearSynced}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold hover:bg-slate-50"
            >
              <Trash2 className="w-3.5 h-3.5" /> Clear Synced
            </button>
            <button
              type="button"
              disabled={!isOnline || isSyncing}
              onClick={() => triggerSync({ silent: false }).then(loadQueue)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white text-xs font-semibold"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
              {isSyncing ? 'Syncing...' : 'Sync / Retry Failed'}
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-600 uppercase text-xs">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Student</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Mode</th>
                <th className="px-4 py-3">Sync Status</th>
                <th className="px-4 py-3">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {queueItems.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                    No offline queued records stored in IndexedDB.
                  </td>
                </tr>
              ) : (
                queueItems.map((item) => (
                  <tr key={item.recordUid}>
                    <td className="px-4 py-3 font-medium">{item.attendanceDate}</td>
                    <td className="px-4 py-3">{item.rollNumber} • {item.studentName}</td>
                    <td className="px-4 py-3 font-semibold">{item.status}</td>
                    <td className="px-4 py-3 text-xs">{item.markedMode}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                        item.syncStatus === 'SYNCED' ? 'bg-emerald-100 text-emerald-800' :
                        item.syncStatus === 'FAILED' ? 'bg-rose-100 text-rose-800' :
                        item.syncStatus === 'SYNCING' ? 'bg-sky-100 text-sky-800' :
                        'bg-amber-100 text-amber-800'
                      }`}>
                        {item.syncStatus}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">{item.errorMessage || '—'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Offline Login & QR Limitations Notice */}
      <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 space-y-2 text-sm text-amber-950">
        <h3 className="font-bold flex items-center gap-2">
          <ShieldAlert className="w-5 h-5 text-amber-700" />
          Known Limitations of Offline Login & QR Scanning
        </h3>
        <ul className="list-disc pl-5 space-y-1 text-xs leading-relaxed text-amber-900">
          <li>
            <strong>Initial Login Requires Connectivity:</strong> For security, plain-text passwords are never cached locally. Teachers must sign in once while online so the JWT session and class roster are cached in IndexedDB.
          </li>
          <li>
            <strong>Token Expiration During Extended Offline Periods:</strong> If a teacher&apos;s JWT expires while offline, attendance marking continues uninterrupted in IndexedDB; upon reconnection, the system prompts for re-authentication before transmitting pending records.
          </li>
          <li>
            <strong>Camera QR Scanning Environment:</strong> Browser camera access requires HTTPS (or <code>localhost</code>) and camera permission. Low-light conditions or damaged ID cards can be handled using the manual QR UID entry or manual roll-call fallback.
          </li>
        </ul>
      </div>
    </div>
  );
}
