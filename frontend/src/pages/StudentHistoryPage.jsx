import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Download, Printer } from 'lucide-react';
import axiosClient from '../api/axiosClient';
import { useNotification } from '../context/NotificationContext';
import { exportToCsv } from '../utils/exportCsv';

export default function StudentHistoryPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { error } = useNotification();

  const [students, setStudents] = useState([]);
  const [selectedId, setSelectedId] = useState(id || '');
  const [historyData, setHistoryData] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    axiosClient.get('/students').then((res) => {
      const list = res.data || [];
      setStudents(list);
      if (!id && list.length > 0 && !selectedId) {
        setSelectedId(String(list[0].id));
      }
    }).catch(() => {});
  }, [id, selectedId]);

  useEffect(() => {
    if (id) setSelectedId(id);
  }, [id]);

  useEffect(() => {
    if (!selectedId) return;
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const res = await axiosClient.get(`/attendance/student/${selectedId}/history`);
        if (active) setHistoryData(res.data);
      } catch (err) {
        if (active) error(err.response?.data?.message || 'Failed to load student attendance history');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, [selectedId, error]);

  const handleExport = () => {
    if (!historyData) return;
    exportToCsv(
      `student-history-${historyData.student.rollNumber}.csv`,
      ['Date', 'Status', 'Mode', 'Marked By', 'Recorded Timestamp'],
      (historyData.history || []).map((h) => [
        h.attendanceDate,
        h.status,
        h.markedMode,
        h.markedByName || '',
        h.clientCreatedAt || h.createdAt || ''
      ])
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 no-print">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Student Attendance History</h1>
          <p className="text-sm text-slate-600">Inspect individual student attendance trends and session-by-session logs.</p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleExport}
            disabled={!historyData?.history?.length}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-sm font-semibold disabled:opacity-50"
          >
            <Download className="w-4 h-4" /> Export CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold"
          >
            <Printer className="w-4 h-4" /> Print
          </button>
        </div>
      </div>

      {/* Student Selector */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm no-print">
        <label className="block text-xs font-semibold text-slate-600 mb-1">Select Student</label>
        <select
          value={selectedId}
          onChange={(e) => {
            setSelectedId(e.target.value);
            if (id) navigate(`/students/${e.target.value}/history`);
          }}
          className="w-full sm:max-w-md px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white"
        >
          <option value="">Choose a student...</option>
          {students.map((s) => (
            <option key={s.id} value={s.id}>
              {s.rollNumber} • {s.fullName} ({s.className}-{s.section})
            </option>
          ))}
        </select>
      </div>

      {historyData && (
        <>
          <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-slate-900">{historyData.student.fullName}</h2>
              <p className="text-sm text-slate-600">
                {historyData.student.className} - Sec {historyData.student.section} • Roll No: <strong>{historyData.student.rollNumber}</strong> • UID: <span className="font-mono text-xs">{historyData.student.studentUid}</span>
              </p>
            </div>
            <div className="text-left sm:text-right">
              <p className="text-xs font-semibold uppercase text-slate-500">Attendance Percentage</p>
              <p className="text-3xl font-bold text-brand-700">{historyData.attendancePercentage}%</p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-white p-4 rounded-xl border border-slate-200">
              <p className="text-xs text-slate-500 font-semibold">Total Sessions</p>
              <p className="text-xl font-bold">{historyData.totalDays}</p>
            </div>
            <div className="bg-emerald-50 p-4 rounded-xl border border-emerald-200">
              <p className="text-xs text-emerald-700 font-semibold">Present</p>
              <p className="text-xl font-bold text-emerald-900">{historyData.presentDays}</p>
            </div>
            <div className="bg-rose-50 p-4 rounded-xl border border-rose-200">
              <p className="text-xs text-rose-700 font-semibold">Absent</p>
              <p className="text-xl font-bold text-rose-900">{historyData.absentDays}</p>
            </div>
            <div className="bg-amber-50 p-4 rounded-xl border border-amber-200">
              <p className="text-xs text-amber-700 font-semibold">Late / Excused</p>
              <p className="text-xl font-bold text-amber-900">{historyData.lateDays + historyData.excusedDays}</p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-slate-600 uppercase text-xs">
                <tr>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Mode</th>
                  <th className="px-4 py-3">Marked By</th>
                  <th className="px-4 py-3">Sync Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-slate-500">Loading history...</td>
                  </tr>
                ) : historyData.history.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-slate-500">No attendance history yet.</td>
                  </tr>
                ) : (
                  historyData.history.map((h) => (
                    <tr key={h.recordUid} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-semibold">{h.attendanceDate}</td>
                      <td className="px-4 py-3">
                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          h.status === 'PRESENT' ? 'bg-emerald-100 text-emerald-800' :
                          h.status === 'ABSENT' ? 'bg-rose-100 text-rose-800' :
                          h.status === 'LATE' ? 'bg-amber-100 text-amber-800' :
                          'bg-sky-100 text-sky-800'
                        }`}>
                          {h.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs font-semibold text-slate-600">{h.markedMode}</td>
                      <td className="px-4 py-3 text-slate-600">{h.markedByName || '—'}</td>
                      <td className="px-4 py-3 text-xs font-semibold text-emerald-700">{h.syncStatus}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
