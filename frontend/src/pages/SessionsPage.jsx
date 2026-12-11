import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, QrCode, ClipboardCheck, CheckSquare, WifiOff } from 'lucide-react';
import axiosClient from '../api/axiosClient';
import { useSync } from '../context/SyncContext';
import { useNotification } from '../context/NotificationContext';
import { getCachedClasses, getOfflineSessions } from '../offline/db';
import { createOrUpdateLocalSession } from '../offline/syncEngine';

export default function SessionsPage() {
  const { isOnline, refreshSummary } = useSync();
  const { success, error } = useNotification();
  const navigate = useNavigate();

  const [classes, setClasses] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);

  const [form, setForm] = useState({
    classId: '',
    sessionDate: new Date().toISOString().slice(0, 10),
    mode: 'QR',
    notes: ''
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const localSessions = await getOfflineSessions();
      if (navigator.onLine) {
        const [clsRes, sesRes] = await Promise.all([
          axiosClient.get('/classes'),
          axiosClient.get('/attendance/sessions')
        ]);
        const clsList = clsRes.data || [];
        setClasses(clsList);
        if (!form.classId && clsList.length > 0) {
          setForm((prev) => ({ ...prev, classId: String(clsList[0].id) }));
        }

        const serverSessions = (sesRes.data || []).map((s) => ({ ...s, syncStatus: 'SYNCED' }));
        const serverUids = new Set(serverSessions.map((s) => s.sessionUid));
        const unsyncedLocal = localSessions.filter((ls) => !serverUids.has(ls.sessionUid));
        setSessions([...unsyncedLocal, ...serverSessions]);
      } else {
        const cachedCls = await getCachedClasses();
        setClasses(cachedCls);
        if (!form.classId && cachedCls.length > 0) {
          setForm((prev) => ({ ...prev, classId: String(cachedCls[0].id) }));
        }
        setSessions(localSessions);
      }
    } catch (err) {
      setSessions(await getOfflineSessions());
      setClasses(await getCachedClasses());
      error(err.response?.data?.message || 'Loaded cached offline sessions');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOnline]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.classId || !form.sessionDate) {
      error('Select class and date.');
      return;
    }

    const selectedClass = classes.find((c) => String(c.id) === form.classId);
    try {
      let targetUid;
      if (navigator.onLine) {
        const res = await axiosClient.post('/attendance/sessions', {
          classId: Number(form.classId),
          sessionDate: form.sessionDate,
          mode: form.mode,
          notes: form.notes
        });
        await createOrUpdateLocalSession(res.data, true);
        targetUid = res.data.sessionUid;
        success('Attendance session created on server.');
      } else {
        const local = await createOrUpdateLocalSession({
          classId: Number(form.classId),
          className: selectedClass?.className || '',
          section: selectedClass?.section || '',
          sessionDate: form.sessionDate,
          mode: form.mode,
          status: 'OPEN',
          notes: form.notes
        }, false);
        targetUid = local.sessionUid;
        await refreshSummary();
        success('Offline attendance session saved locally in IndexedDB.');
      }
      navigate(form.mode === 'QR' ? `/sessions/${targetUid}/qr` : `/sessions/${targetUid}/manual`);
    } catch (err) {
      error(err.response?.data?.message || 'Failed to create attendance session');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Attendance Session Management</h1>
        <p className="text-sm text-slate-600">
          Create a new QR or Manual attendance session, or resume an existing session. Works both online and offline.
        </p>
      </div>

      {/* Create Session Card */}
      <form onSubmit={handleCreate} className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">Start New Attendance Session</h2>
          {!isOnline && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-semibold">
              <WifiOff className="w-3.5 h-3.5" /> Offline Session Creation Enabled
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Class *</label>
            <select
              required
              value={form.classId}
              onChange={(e) => setForm({ ...form, classId: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
            >
              <option value="">Select Class</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.className} - {c.section}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Date *</label>
            <input
              type="date"
              required
              value={form.sessionDate}
              onChange={(e) => setForm({ ...form, sessionDate: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Mode *</label>
            <select
              value={form.mode}
              onChange={(e) => setForm({ ...form, mode: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
            >
              <option value="QR">QR Code Scanner</option>
              <option value="MANUAL">Manual Roll Call</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Notes (Optional)</label>
            <input
              type="text"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Morning roll call"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold"
          >
            <Plus className="w-4 h-4" />
            Create & Start Session
          </button>
        </div>
      </form>

      {/* Sessions Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h3 className="font-bold text-slate-900">Attendance Sessions</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-600 uppercase text-xs">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Class</th>
                <th className="px-4 py-3">Mode</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Sync</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-500">Loading sessions...</td>
                </tr>
              ) : sessions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-500">No sessions yet.</td>
                </tr>
              ) : (
                sessions.map((s) => {
                  const key = s.sessionUid;
                  return (
                    <tr key={key} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-semibold">{s.sessionDate}</td>
                      <td className="px-4 py-3">{s.className} - {s.section}</td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-xs font-semibold">{s.mode}</span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          s.status === 'SUBMITTED' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                        }`}>
                          {s.status}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          s.syncStatus === 'SYNCED' ? 'bg-emerald-50 text-emerald-700' :
                          s.syncStatus === 'FAILED' ? 'bg-rose-100 text-rose-700' :
                          'bg-amber-100 text-amber-800'
                        }`}>
                          {s.syncStatus || 'SYNCED'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-2">
                          <Link
                            to={`/sessions/${key}/qr`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-brand-50 text-brand-700 hover:bg-brand-100 text-xs font-semibold"
                          >
                            <QrCode className="w-3.5 h-3.5" /> QR
                          </Link>
                          <Link
                            to={`/sessions/${key}/manual`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-sky-50 text-sky-700 hover:bg-sky-100 text-xs font-semibold"
                          >
                            <ClipboardCheck className="w-3.5 h-3.5" /> Manual
                          </Link>
                          <Link
                            to={`/sessions/${key}/verify`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 text-xs font-semibold"
                          >
                            <CheckSquare className="w-3.5 h-3.5" /> Verify
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
