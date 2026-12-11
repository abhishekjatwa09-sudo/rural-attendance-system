import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCheck, Save, QrCode, WifiOff } from 'lucide-react';
import axiosClient from '../api/axiosClient';
import { useSync } from '../context/SyncContext';
import { useNotification } from '../context/NotificationContext';
import { createOrUpdateLocalSession, queueAttendanceRecord } from '../offline/syncEngine';
import { loadSessionContext } from '../utils/sessionResolver';

const STATUSES = ['PRESENT', 'ABSENT', 'LATE', 'EXCUSED'];

export default function ManualAttendancePage() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const { isOnline, refreshSummary } = useSync();
  const { success, error } = useNotification();

  const [session, setSession] = useState(null);
  const [students, setStudents] = useState([]);
  const [statusMap, setStatusMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const ctx = await loadSessionContext(sessionId);
        if (!active) return;
        setSession(ctx.session);
        setStudents(ctx.students);

        const initial = {};
        for (const s of ctx.students) {
          const existing = ctx.recordByStudentId.get(Number(s.id));
          initial[s.id] = existing?.status || 'PRESENT';
        }
        setStatusMap(initial);
      } catch (err) {
        error(err.message || 'Unable to load session');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, [sessionId, error]);

  const markAll = (st) => {
    const next = {};
    for (const s of students) next[s.id] = st;
    setStatusMap(next);
  };

  const handleSave = async (andVerify = false) => {
    if (!session || students.length === 0) return;
    setSaving(true);
    try {
      if (navigator.onLine && session.id) {
        await axiosClient.post('/attendance/bulk-mark', {
          sessionId: session.id,
          submitSession: false,
          entries: students.map((s) => ({
            studentId: s.id,
            status: statusMap[s.id] || 'PRESENT',
            markedMode: 'MANUAL'
          }))
        });
        success('Attendance saved to server.');
      } else {
        await createOrUpdateLocalSession(session, Boolean(session.id));
        for (const s of students) {
          await queueAttendanceRecord({
            sessionUid: session.sessionUid,
            student: s,
            classId: session.classId,
            attendanceDate: session.sessionDate,
            status: statusMap[s.id] || 'PRESENT',
            markedMode: 'MANUAL',
            alreadySynced: false
          });
        }
        await refreshSummary();
        success('Saved offline in IndexedDB! Will sync automatically when internet returns.');
      }
      if (andVerify) {
        navigate(`/sessions/${session.sessionUid}/verify`);
      }
    } catch (err) {
      // Fallback to IndexedDB if network drops mid-request!
      if (!err.response) {
        await createOrUpdateLocalSession(session, Boolean(session.id));
        for (const s of students) {
          await queueAttendanceRecord({
            sessionUid: session.sessionUid,
            student: s,
            classId: session.classId,
            attendanceDate: session.sessionDate,
            status: statusMap[s.id] || 'PRESENT',
            markedMode: 'MANUAL',
            alreadySynced: false
          });
        }
        await refreshSummary();
        success('Connection lost—saved safely to IndexedDB offline queue.');
        if (andVerify) navigate(`/sessions/${session.sessionUid}/verify`);
      } else {
        error(err.response?.data?.message || 'Failed to save attendance');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link to="/sessions" className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Manual Attendance</h1>
            <p className="text-sm text-slate-600">
              {session ? `${session.className} - Sec ${session.section} • ${session.sessionDate}` : 'Loading session...'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {!isOnline && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-100 text-amber-800 text-xs font-semibold">
              <WifiOff className="w-3.5 h-3.5" /> Offline Mode
            </span>
          )}
          <Link
            to={`/sessions/${session?.sessionUid || sessionId}/qr`}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-sm font-semibold"
          >
            <QrCode className="w-4 h-4" /> Switch to QR
          </Link>
          <button
            type="button"
            onClick={() => markAll('PRESENT')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-50 text-emerald-800 hover:bg-emerald-100 text-sm font-semibold"
          >
            <CheckCheck className="w-4 h-4" /> Mark All Present
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-600 uppercase text-xs">
              <tr>
                <th className="px-4 py-3">Roll No</th>
                <th className="px-4 py-3">Student Name</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={3} className="px-4 py-8 text-center text-slate-500">Loading class roster...</td>
                </tr>
              ) : students.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-4 py-8 text-center text-slate-500">
                    No students found in this class (or cache offline roster while online).
                  </td>
                </tr>
              ) : (
                students.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-semibold text-slate-900">{s.rollNumber}</td>
                    <td className="px-4 py-3 font-medium text-slate-800">{s.fullName}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1.5">
                        {STATUSES.map((st) => {
                          const active = statusMap[s.id] === st;
                          const activeClass =
                            st === 'PRESENT'
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : st === 'ABSENT'
                              ? 'bg-rose-600 text-white border-rose-600'
                              : st === 'LATE'
                              ? 'bg-amber-500 text-white border-amber-500'
                              : 'bg-sky-600 text-white border-sky-600';
                          return (
                            <button
                              key={st}
                              type="button"
                              onClick={() => setStatusMap((prev) => ({ ...prev, [s.id]: st }))}
                              className={`px-3 py-1 rounded-lg text-xs font-semibold border transition ${
                                active ? activeClass : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                              }`}
                            >
                              {st}
                            </button>
                          );
                        })}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="p-4 bg-slate-50 border-t border-slate-200 flex flex-wrap justify-end gap-3">
          <button
            type="button"
            disabled={saving || students.length === 0}
            onClick={() => handleSave(false)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-sm font-semibold disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            Save Draft
          </button>
          <button
            type="button"
            disabled={saving || students.length === 0}
            onClick={() => handleSave(true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold disabled:opacity-50"
          >
            Save & Proceed to Verification
          </button>
        </div>
      </div>
    </div>
  );
}
