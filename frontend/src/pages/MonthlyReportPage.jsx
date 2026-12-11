import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, Printer, Search } from 'lucide-react';
import axiosClient from '../api/axiosClient';
import { useNotification } from '../context/NotificationContext';
import { exportToCsv } from '../utils/exportCsv';

export default function MonthlyReportPage() {
  const { error } = useNotification();
  const now = new Date();

  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [classId, setClassId] = useState('');
  const [search, setSearch] = useState('');
  const [classes, setClasses] = useState([]);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    axiosClient.get('/classes').then((r) => setClasses(r.data || [])).catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const res = await axiosClient.get('/reports/monthly', {
          params: { year, month, ...(classId ? { classId } : {}) }
        });
        if (active) setReport(res.data);
      } catch (err) {
        if (active) error(err.response?.data?.message || 'Failed to load monthly report');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, [year, month, classId, error]);

  const filteredStudents = (report?.studentSummaries || []).filter((s) => {
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return s.fullName.toLowerCase().includes(q) || s.rollNumber.toLowerCase().includes(q);
  });

  const handleExportCsv = () => {
    exportToCsv(
      `monthly-attendance-${year}-${String(month).padStart(2, '0')}.csv`,
      ['Roll No', 'Student Name', 'Class', 'Section', 'Total Days', 'Present', 'Late', 'Absent', 'Excused', 'Attendance %'],
      filteredStudents.map((s) => [
        s.rollNumber,
        s.fullName,
        s.className,
        s.section,
        s.totalDays,
        s.presentDays,
        s.lateDays,
        s.absentDays,
        s.excusedDays,
        `${s.attendancePercentage}%`
      ])
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 no-print">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Monthly Attendance Report</h1>
          <p className="text-sm text-slate-600">Class-wise and student-wise monthly attendance summary & percentages.</p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredStudents.length === 0}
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
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm grid grid-cols-1 sm:grid-cols-4 gap-3 no-print">
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Month</label>
          <select
            value={month}
            onChange={(e) => setMonth(Number(e.target.value))}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
          >
            {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
              <option key={m} value={m}>
                {new Date(2026, m - 1, 1).toLocaleString('default', { month: 'long' })}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Year</label>
          <input
            type="number"
            min={2020}
            max={2035}
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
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

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm">
          <p className="text-xs font-semibold text-slate-500">Classes Tracked</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{report?.totalClassesTracked ?? 0}</p>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm">
          <p className="text-xs font-semibold text-slate-500">Total Students</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{report?.totalStudents ?? 0}</p>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm">
          <p className="text-xs font-semibold text-slate-500">Sessions Conducted</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{report?.totalSessions ?? 0}</p>
        </div>
        <div className="bg-emerald-50 rounded-2xl p-4 border border-emerald-200">
          <p className="text-xs font-semibold text-emerald-700">Overall Attendance</p>
          <p className="text-2xl font-bold text-emerald-900 mt-1">{report?.overallAttendancePercentage ?? 0}%</p>
        </div>
      </div>

      {/* Class-wise Summary Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200">
          <h3 className="font-bold text-slate-900 text-sm">Class-wise Attendance Summary</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-600 uppercase text-xs">
              <tr>
                <th className="px-4 py-3">Class</th>
                <th className="px-4 py-3">Students</th>
                <th className="px-4 py-3">Total Entries</th>
                <th className="px-4 py-3">Present</th>
                <th className="px-4 py-3">Absent</th>
                <th className="px-4 py-3">Late</th>
                <th className="px-4 py-3">Attendance %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(report?.classSummaries || []).map((c) => (
                <tr key={c.classId} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-semibold">{c.className} - {c.section}</td>
                  <td className="px-4 py-3">{c.totalStudents}</td>
                  <td className="px-4 py-3">{c.totalRecords}</td>
                  <td className="px-4 py-3 text-emerald-700 font-semibold">{c.presentCount}</td>
                  <td className="px-4 py-3 text-rose-700 font-semibold">{c.absentCount}</td>
                  <td className="px-4 py-3 text-amber-700 font-semibold">{c.lateCount}</td>
                  <td className="px-4 py-3 font-bold">{c.attendancePercentage}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Student-wise Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200">
          <h3 className="font-bold text-slate-900 text-sm">Student-wise Monthly Attendance</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-600 uppercase text-xs">
              <tr>
                <th className="px-4 py-3">Roll No</th>
                <th className="px-4 py-3">Student Name</th>
                <th className="px-4 py-3">Class</th>
                <th className="px-4 py-3">Days</th>
                <th className="px-4 py-3">Present</th>
                <th className="px-4 py-3">Absent</th>
                <th className="px-4 py-3">Late</th>
                <th className="px-4 py-3">Attendance %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-slate-500">Loading monthly report...</td>
                </tr>
              ) : filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-slate-500">No student summaries found.</td>
                </tr>
              ) : (
                filteredStudents.map((s) => (
                  <tr key={s.studentId} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-semibold">{s.rollNumber}</td>
                    <td className="px-4 py-3">
                      <Link to={`/students/${s.studentId}/history`} className="font-medium text-brand-700 hover:underline">
                        {s.fullName}
                      </Link>
                    </td>
                    <td className="px-4 py-3">{s.className} - {s.section}</td>
                    <td className="px-4 py-3">{s.totalDays}</td>
                    <td className="px-4 py-3 text-emerald-700 font-semibold">{s.presentDays}</td>
                    <td className="px-4 py-3 text-rose-700 font-semibold">{s.absentDays}</td>
                    <td className="px-4 py-3 text-amber-700 font-semibold">{s.lateDays}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                        s.attendancePercentage >= 75
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-rose-100 text-rose-800'
                      }`}>
                        {s.attendancePercentage}%
                      </span>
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
