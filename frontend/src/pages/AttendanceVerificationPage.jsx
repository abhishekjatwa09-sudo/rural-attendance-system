import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, RefreshCw } from 'lucide-react';
import axiosClient from '../api/axiosClient';
import { useSync } from '../context/SyncContext';
import { useNotification } from '../context/NotificationContext';
import { createOrUpdateLocalSession, queueAttendanceRecord } from '../offline/syncEngine';
import { loadSessionContext } from '../utils/sessionResolver';
import ConfirmDialog from '../components/ConfirmDialog';

const STATUSES = ['PRESENT', 'ABSENT', 'LATE', 'EXCUSED'];

export default function AttendanceVerificationPage() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const { isOnline, refreshSummary, triggerSync, isSyncing } = useSync();
  const { success, error } = useNotification();

  const [session, setSession] = useState(null);
  const [students, setStudents] = useState([]);
  const [statusMap, setStatusMap] = useState({});
  const [syncMap, setSyncMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const loadAll = async () => {
    setLoading(true);
    try {
      const ctx = await loadSessionContext(sessionId);
      setSession(ctx.session);
      setStudents(ctx.students);

      const st = {};
      const sy = {};
      for (const s of ctx.students) {
        const rec = ctx.recordByStudentId.get(Number(s.id));
        st[s.id] = rec?.status || 'ABSENT';
        sy[s.id] = rec?.syncStatus || 'UNMARKED';
      }
      setStatusMap(st);
      setSyncMap(sy);
    } catch (err) {
      error(err.message || 'Unable to load session for verification');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId]);

  const counts = students.reduce(
    (acc, s) => {
      const val = statusMap[s.id] || 'ABSENT';
      acc[val] = (acc[val] || 0) + 1;
      return acc;
    },
    { PRESENT: 0, ABSENT: 0, LATE: 0, EXCUSED: 0 }
  );

  const handleFinalSubmit = async () => {
    setConfirmOpen(false);
    if (!session) return;

    try {
      if (navigator.onLine && session.id) {
        await axiosClient.post('/attendance/bulk-mark', {
          sessionId: session.id,
          submitSession: true,
          entries: students.map((s) => ({
            studentId: s.id,
            status: statusMap[s.id] || 'ABSENT',
            markedMode: session.mode || 'MANUAL'
          }))
        });
        success('Attendance verified and submitted to central database!');
      } else {
        await createOrUpdateLocalSession({ ...session, status: 'SUBMITTED' }, false);
        for (const s of students) {
          await queueAttendanceRecord({
            sessionUid: session.sessionUid,
            student: s,
            classId: session.classId,
            attendanceDate: session.sessionDate,
            status: statusMap[s.id] || 'ABSENT',
            markedMode: session.mode || 'MANUAL',
            alreadySynced: false
          });
        }
        await refreshSummary();
        success('Session verified & saved offline in IndexedDB! It will auto-sync when online.');
      }
      navigate('/sessions');
    } catch (err) {
      error(err.response?.data?.message || 'Failed to submit attendance');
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
            <h1 className="text-2xl font-bold text-slate-900">Verify & Submit Attendance</h1>
            <p className="text-sm text-slate-600">
              {session ? `${session.className} - Sec ${session.section} • ${session.sessionDate}` : 'Loading...'}
              {' • Unmarked students default to ABSENT—review carefully before submitting.'}
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={!isOnline || isSyncing}
          onClick={async () => {
            await triggerSync({ silent: false });
            loadAll();
          }}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-50 text-sm font-semibold"
        >
          <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} />
          Sync Now
        </button>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3.5">
          <p className="text-xs font-semibold text-emerald-700">Present</p>
          <p className="text-xl font-bold text-emerald-900">{counts.PRESENT}</p>
        </div>
        <div className="bg-rose-50 border border-rose-200 rounded-xl p-3.5">
          <p className="text-xs font-semibold text-rose-700">Absent</p>
          <p className="text-xl font-bold text-rose-900">{counts.ABSENT}</p>
        </div>
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5">
          <p className="text-xs font-semibold text-amber-700">Late</p>
          <p className="text-xl font-bold text-amber-900">{counts.LATE}</p>
        </div>
        <div className="bg-sky-50 border border-sky-200 rounded-xl p-3.5">
          <p className="text-xs font-semibold text-sky-700">Excused</p>
          <p className="text-xl font-bold text-sky-900">{counts.EXCUSED}</p>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-600 uppercase text-xs">
              <tr>
                <th className="px-4 py-3">Roll No</th>
                <th className="px-4 py-3">Student Name</th>
                <th className="px-4 py-3">Attendance Status</th>
                <th className="px-4 py-3">Sync Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-slate-500">Loading verification table...</td>
                </tr>
              ) : (
                students.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-semibold">{s.rollNumber}</td>
                    <td className="px-4 py-3 font-medium">{s.fullName}</td>
                    <td className="px-4 py-3">
                      <select
                        value={statusMap[s.id] || 'ABSENT'}
                        onChange={(e) => setStatusMap((prev) => ({ ...prev, [s.id]: e.target.value }))}
                        className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold bg-white"
                      >
                        {STATUSES.map((st) => (
                          <option key={st} value={st}>{st}</option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                        syncMap[s.id] === 'SYNCED' ? 'bg-emerald-100 text-emerald-800' :
                        syncMap[s.id] === 'FAILED' ? 'bg-rose-100 text-rose-800' :
                        syncMap[s.id] === 'PENDING' ? 'bg-amber-100 text-amber-800' :
                        'bg-slate-100 text-slate-600'
                      }`}>
                        {syncMap[s.id]}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end gap-3">
          <button
            type="button"
            disabled={students.length === 0}
            onClick={() => setConfirmOpen(true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold disabled:opacity-50"
          >
            <CheckCircle2 className="w-4 h-4" />
            Final Submit Attendance
          </button>
        </div>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Confirm Final Attendance Submission"
        message={`Submit attendance for ${session?.className} - ${session?.section} (${counts.PRESENT} Present, ${counts.ABSENT} Absent, ${counts.LATE} Late, ${counts.EXCUSED} Excused)?`}
        confirmLabel="Submit Attendance"
        onConfirm={handleFinalSubmit}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
