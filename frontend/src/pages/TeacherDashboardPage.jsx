import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Users,
  QrCode,
  ClipboardCheck,
  Database,
  RefreshCw,
  CalendarCheck
} from 'lucide-react';
import axiosClient from '../api/axiosClient';
import { useSync } from '../context/SyncContext';
import { useNotification } from '../context/NotificationContext';
import { getCachedClasses, getCachedStudents } from '../offline/db';
import { createOrUpdateLocalSession } from '../offline/syncEngine';

export default function TeacherDashboardPage() {
  const { isOnline, summary, refreshOfflineRoster, triggerSync, isSyncing } = useSync();
  const { success, error } = useNotification();
  const navigate = useNavigate();

  const [classes, setClasses] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        if (navigator.onLine) {
          const [clsRes, statsRes] = await Promise.all([
            axiosClient.get('/classes'),
            axiosClient.get('/reports/dashboard')
          ]);
          if (active) {
            setClasses(clsRes.data || []);
            setStats(statsRes.data);
          }
        } else {
          const [cachedClasses, cachedStudents] = await Promise.all([
            getCachedClasses(),
            getCachedStudents()
          ]);
          if (active) {
            setClasses(cachedClasses);
            setStats({
              totalClasses: cachedClasses.length,
              totalStudents: cachedStudents.length,
              todaySessionsCount: summary.pendingSessions,
              todayAttendancePercentage: 0,
              recentSessions: []
            });
          }
        }
      } catch {
        const cachedClasses = await getCachedClasses();
        if (active) setClasses(cachedClasses);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, [isOnline, summary.pendingSessions]);

  const startQuickSession = async (cls, mode) => {
    const today = new Date().toISOString().slice(0, 10);
    try {
      if (navigator.onLine) {
        const res = await axiosClient.post('/attendance/sessions', {
          classId: cls.id,
          sessionDate: today,
          mode,
          notes: `Quick ${mode} session`
        });
        await createOrUpdateLocalSession(res.data, true);
        success(`Session ready for ${cls.className} - ${cls.section}`);
        navigate(mode === 'QR' ? `/sessions/${res.data.sessionUid}/qr` : `/sessions/${res.data.sessionUid}/manual`);
      } else {
        const local = await createOrUpdateLocalSession({
          classId: cls.id,
          className: cls.className,
          section: cls.section,
          sessionDate: today,
          mode,
          status: 'OPEN',
          notes: `Offline ${mode} session`
        }, false);
        success(`Offline session created for ${cls.className} - ${cls.section}`);
        navigate(mode === 'QR' ? `/sessions/${local.sessionUid}/qr` : `/sessions/${local.sessionUid}/manual`);
      }
    } catch (err) {
      error(err.response?.data?.message || 'Unable to start attendance session');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Teacher Dashboard</h1>
          <p className="text-sm text-slate-600">
            Mark QR or manual attendance for your assigned classes—even without internet connectivity.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={!isOnline}
            onClick={() => refreshOfflineRoster({ silent: false })}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-50 text-slate-700 text-sm font-semibold"
          >
            <Database className="w-4 h-4 text-brand-600" />
            Refresh Offline Cache
          </button>
          <Link
            to="/sessions"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold"
          >
            <CalendarCheck className="w-4 h-4" />
            Manage Sessions
          </Link>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase text-slate-500">Assigned Classes</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{loading ? '...' : classes.length}</p>
          </div>
          <div className="p-3 rounded-xl bg-sky-50 text-sky-700">
            <BookOpen className="w-6 h-6" />
          </div>
        </div>
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase text-slate-500">My Students</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{loading ? '...' : (stats?.totalStudents ?? '—')}</p>
          </div>
          <div className="p-3 rounded-xl bg-emerald-50 text-emerald-700">
            <Users className="w-6 h-6" />
          </div>
        </div>
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase text-slate-500">Offline Pending Sync</p>
            <p className="text-2xl font-bold text-amber-600 mt-1">{summary.actionableCount}</p>
          </div>
          <button
            type="button"
            disabled={!isOnline || isSyncing}
            onClick={() => triggerSync({ silent: false })}
            className="p-3 rounded-xl bg-amber-50 text-amber-700 hover:bg-amber-100 disabled:opacity-50"
            title="Sync pending offline records"
          >
            <RefreshCw className={`w-6 h-6 ${isSyncing ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Assigned Classes Quick Actions */}
      <div>
        <h2 className="text-lg font-bold text-slate-900 mb-3">Your Assigned Classes</h2>
        {classes.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 border border-slate-200 text-center text-slate-500">
            {loading ? 'Loading assigned classes...' : 'No classes assigned to your account yet.'}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {classes.map((cls) => (
              <div key={cls.id} className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold text-slate-900">
                      {cls.className} - Section {cls.section}
                    </h3>
                    <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-brand-50 text-brand-700">
                      {cls.studentCount ?? '—'} Students
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    Room: {cls.roomNumber || 'N/A'} • Year: {cls.academicYear}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => startQuickSession(cls, 'QR')}
                    className="flex-1 inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold"
                  >
                    <QrCode className="w-4 h-4" />
                    QR Attendance
                  </button>
                  <button
                    type="button"
                    onClick={() => startQuickSession(cls, 'MANUAL')}
                    className="flex-1 inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-sm font-semibold"
                  >
                    <ClipboardCheck className="w-4 h-4" />
                    Manual Roll Call
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
