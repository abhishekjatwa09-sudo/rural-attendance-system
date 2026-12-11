import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  BookOpen,
  GraduationCap,
  CalendarCheck,
  TrendingUp,
  ArrowRight,
  RefreshCw,
  FileBarChart2
} from 'lucide-react';
import axiosClient from '../api/axiosClient';
import { useSync } from '../context/SyncContext';
import { getCachedClasses, getCachedStudents } from '../offline/db';

export default function AdminDashboardPage() {
  const { isOnline, summary, triggerSync, isSyncing } = useSync();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        if (navigator.onLine) {
          const res = await axiosClient.get('/reports/dashboard');
          if (active) setStats(res.data);
        } else {
          const [classes, students] = await Promise.all([getCachedClasses(), getCachedStudents()]);
          if (active) {
            setStats({
              totalStudents: students.length,
              totalClasses: classes.length,
              totalTeachers: '-',
              todaySessionsCount: summary.pendingSessions,
              todayAttendancePercentage: 0,
              recentSessions: []
            });
          }
        }
      } catch {
        const [classes, students] = await Promise.all([getCachedClasses(), getCachedStudents()]);
        if (active) {
          setStats({
            totalStudents: students.length,
            totalClasses: classes.length,
            totalTeachers: '-',
            todaySessionsCount: 0,
            todayAttendancePercentage: 0,
            recentSessions: []
          });
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, [isOnline, summary.pendingSessions]);

  const cards = [
    { label: 'Total Students', value: stats?.totalStudents ?? '—', icon: Users, color: 'bg-emerald-50 text-emerald-700', to: '/students' },
    { label: 'Active Classes', value: stats?.totalClasses ?? '—', icon: BookOpen, color: 'bg-sky-50 text-sky-700', to: '/classes' },
    { label: 'Teachers', value: stats?.totalTeachers ?? '—', icon: GraduationCap, color: 'bg-indigo-50 text-indigo-700', to: '/teachers' },
    {
      label: "Today's Attendance",
      value: stats ? `${stats.todayAttendancePercentage}%` : '—',
      icon: TrendingUp,
      color: 'bg-amber-50 text-amber-700',
      to: '/reports/daily'
    }
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Admin Dashboard</h1>
          <p className="text-sm text-slate-600">School-wide overview of classes, teachers, students, and daily attendance.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/students/new"
            className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold"
          >
            + Add Student
          </Link>
          <Link
            to="/reports/daily"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold"
          >
            <FileBarChart2 className="w-4 h-4" />
            Daily Report
          </Link>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <Link
              key={c.label}
              to={c.to}
              className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm hover:shadow-md transition flex items-center justify-between"
            >
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{c.label}</p>
                <p className="text-2xl font-bold text-slate-900 mt-1">{loading ? '...' : c.value}</p>
              </div>
              <div className={`p-3 rounded-xl ${c.color}`}>
                <Icon className="w-6 h-6" />
              </div>
            </Link>
          );
        })}
      </div>

      {/* Offline Sync Banner */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-bold text-slate-900">Offline Synchronization Status</h3>
          <p className="text-sm text-slate-600 mt-0.5">
            Pending: <strong>{summary.pending}</strong> • Synced: <strong>{summary.synced}</strong> • Failed:{' '}
            <strong className="text-rose-600">{summary.failed}</strong>
          </p>
        </div>
        <button
          type="button"
          onClick={() => triggerSync({ silent: false })}
          disabled={!isOnline || isSyncing}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-sm font-semibold"
        >
          <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} />
          {isSyncing ? 'Synchronizing...' : 'Sync Pending Records'}
        </button>
      </div>

      {/* Recent Sessions */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CalendarCheck className="w-5 h-5 text-brand-600" />
            <h3 className="font-bold text-slate-900">Recent Attendance Sessions</h3>
          </div>
          <Link to="/sessions" className="text-sm font-semibold text-brand-700 hover:underline inline-flex items-center gap-1">
            View all <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-600 uppercase text-xs">
              <tr>
                <th className="px-5 py-3">Date</th>
                <th className="px-5 py-3">Class</th>
                <th className="px-5 py-3">Teacher</th>
                <th className="px-5 py-3">Mode</th>
                <th className="px-5 py-3">Marked</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(!stats?.recentSessions || stats.recentSessions.length === 0) ? (
                <tr>
                  <td colSpan={7} className="px-5 py-8 text-center text-slate-500">
                    {loading ? 'Loading sessions...' : 'No attendance sessions recorded yet.'}
                  </td>
                </tr>
              ) : (
                stats.recentSessions.map((s) => (
                  <tr key={s.sessionUid} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3 font-medium">{s.sessionDate}</td>
                    <td className="px-5 py-3">{s.className} - {s.section}</td>
                    <td className="px-5 py-3 text-slate-600">{s.teacherName || '—'}</td>
                    <td className="px-5 py-3">
                      <span className="px-2 py-0.5 rounded-md text-xs font-semibold bg-slate-100 text-slate-700">
                        {s.mode}
                      </span>
                    </td>
                    <td className="px-5 py-3">{s.markedCount} / {s.totalStudents}</td>
                    <td className="px-5 py-3">
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                        s.status === 'SUBMITTED' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                      }`}>
                        {s.status}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <Link to={`/sessions/${s.id}/verify`} className="text-brand-700 font-semibold hover:underline">
                        Review
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
