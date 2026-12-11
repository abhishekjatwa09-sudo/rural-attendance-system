import { useEffect, useState } from 'react';
import { Download, Printer, Search } from 'lucide-react';
import axiosClient from '../api/axiosClient';
import { useNotification } from '../context/NotificationContext';
import { exportToCsv } from '../utils/exportCsv';

export default function DailyReportPage() {
  const { error } = useNotification();

  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [classId, setClassId] = useState('');
  const [search, setSearch] = useState('');
  const [classes, setClasses] = useState([]);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    axiosClient.get('/classes').then((r) => setClasses(r.data || [])).catch(() => {});
  }, []);

  const loadReport = async () => {
    setLoading(true);
    try {
      const res = await axiosClient.get('/reports/daily', {
        params: { date, ...(classId ? { classId } : {}) }
      });
      setReport(res.data);
    } catch (err) {
      error(err.response?.data?.message || 'Failed to load daily report (requires internet)');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReport();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date, classId]);

  const filteredRecords = (report?.records || []).filter((r) => {
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return (
      r.studentName.toLowerCase().includes(q) ||
      r.rollNumber.toLowerCase().includes(q) ||
      r.className.toLowerCase().includes(q)
    );
  });

  const handleExportCsv = () => {
    exportToCsv(
      `daily-attendance-${date}.csv`,
      ['Date', 'Class', 'Section', 'Roll No', 'Student Name', 'Status', 'Mode', 'Marked By'],
      filteredRecords.map((r) => [
        r.attendanceDate,
        r.className,
        r.section,
        r.rollNumber,
        r.studentName,
        r.status,
        r.markedMode,
        r.markedByName || ''
      ])
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 no-print">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Daily Attendance Report</h1>
          <p className="text-sm text-slate-600">Review daily class attendance statistics, print sheets, or export CSV.</p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredRecords.length === 0}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-sm font-semibold disabled:opacity-50"
          >
            <Download className="w-4 h-4" /> Export CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold"
          >
            <Printer className="w-4 h-4" /> Print Report
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm grid grid-cols-1 sm:grid-cols-3 gap-3 no-print">
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Date</label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Class</label>
          <select
            value={classId}
            onChange={(e) => setClassId(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
          >
            <option value="">All Accessible Classes</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.className} - {c.section}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Search Student</label>
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Name or Roll No..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm">
          <p className="text-xs font-semibold text-slate-500">Total Students</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{report?.totalStudents ?? 0}</p>
        </div>
        <div className="bg-emerald-50 rounded-2xl p-4 border border-emerald-200">
          <p className="text-xs font-semibold text-emerald-700">Present (+Late)</p>
          <p className="text-2xl font-bold text-emerald-900 mt-1">
            {(report?.presentCount ?? 0) + (report?.lateCount ?? 0)}
          </p>
        </div>
        <div className="bg-rose-50 rounded-2xl p-4 border border-rose-200">
          <p className="text-xs font-semibold text-rose-700">Absent</p>
          <p className="text-2xl font-bold text-rose-900 mt-1">{report?.absentCount ?? 0}</p>
        </div>
        <div className="bg-sky-50 rounded-2xl p-4 border border-sky-200">
          <p className="text-xs font-semibold text-sky-700">Attendance %</p>
          <p className="text-2xl font-bold text-sky-900 mt-1">{report?.attendancePercentage ?? 0}%</p>
        </div>
      </div>

      {/* Records Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
          <h3 className="font-bold text-slate-900 text-sm">
            {report?.className || 'Report'} • {date}
          </h3>
          <span className="text-xs text-slate-500">{filteredRecords.length} record(s)</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-600 uppercase text-xs">
              <tr>
                <th className="px-4 py-3">Roll No</th>
                <th className="px-4 py-3">Student Name</th>
                <th className="px-4 py-3">Class</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Mode</th>
                <th className="px-4 py-3">Marked By</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-500">Loading daily report...</td>
                </tr>
              ) : filteredRecords.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                    No attendance records found for {date}.
                  </td>
                </tr>
              ) : (
                filteredRecords.map((r) => (
                  <tr key={r.recordUid} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-semibold">{r.rollNumber}</td>
                    <td className="px-4 py-3 font-medium">{r.studentName}</td>
                    <td className="px-4 py-3">{r.className} - {r.section}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                        r.status === 'PRESENT' ? 'bg-emerald-100 text-emerald-800' :
                        r.status === 'ABSENT' ? 'bg-rose-100 text-rose-800' :
                        r.status === 'LATE' ? 'bg-amber-100 text-amber-800' :
                        'bg-sky-100 text-sky-800'
                      }`}>
                        {r.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold text-slate-600">{r.markedMode}</td>
                    <td className="px-4 py-3 text-slate-600">{r.markedByName || '—'}</td>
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
