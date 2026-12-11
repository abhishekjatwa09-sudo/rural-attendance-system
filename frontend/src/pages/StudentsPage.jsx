import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { Plus, Search, QrCode, Edit2, Trash2, History, Printer } from 'lucide-react';
import axiosClient from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';
import { useNotification } from '../context/NotificationContext';
import { getCachedClasses, getCachedStudents } from '../offline/db';
import ConfirmDialog from '../components/ConfirmDialog';
import StudentQrModal from '../components/StudentQrModal';

export default function StudentsPage() {
  const { isAdmin } = useAuth();
  const { success, error } = useNotification();

  const [students, setStudents] = useState([]);
  const [classes, setClasses] = useState([]);
  const [classFilter, setClassFilter] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [qrStudent, setQrStudent] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [bulkPrintMode, setBulkPrintMode] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      if (navigator.onLine) {
        const [stuRes, clsRes] = await Promise.all([
          axiosClient.get('/students', {
            params: {
              ...(classFilter ? { classId: classFilter } : {}),
              ...(search.trim() ? { search: search.trim() } : {})
            }
          }),
          axiosClient.get('/classes')
        ]);
        setStudents(stuRes.data || []);
        setClasses(clsRes.data || []);
      } else {
        const [cachedStu, cachedCls] = await Promise.all([
          getCachedStudents(classFilter || null),
          getCachedClasses()
        ]);
        const q = search.trim().toLowerCase();
        setStudents(
          q
            ? cachedStu.filter(
                (s) =>
                  s.fullName.toLowerCase().includes(q) ||
                  s.rollNumber.toLowerCase().includes(q) ||
                  s.studentUid.toLowerCase().includes(q)
              )
            : cachedStu
        );
        setClasses(cachedCls);
      }
    } catch (err) {
      error(err.response?.data?.message || 'Failed to load students');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [classFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    loadData();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await axiosClient.delete(`/students/${deleteTarget.id}`);
      success(`Deleted student ${deleteTarget.fullName}`);
      setDeleteTarget(null);
      loadData();
    } catch (err) {
      error(err.response?.data?.message || 'Failed to delete student');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 no-print">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Student Management</h1>
          <p className="text-sm text-slate-600">
            Manage enrolled students, filter by class, and generate printable QR ID cards.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setBulkPrintMode((v) => !v)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold"
          >
            <Printer className="w-4 h-4" />
            {bulkPrintMode ? 'Table View' : 'Bulk QR Cards'}
          </button>
          {isAdmin && (
            <Link
              to="/students/new"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold"
            >
              <Plus className="w-4 h-4" />
              Add Student
            </Link>
          )}
        </div>
      </div>

      {/* Filters */}
      <form onSubmit={handleSearchSubmit} className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row gap-3 no-print">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by student name, roll number, or UID..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>
        <select
          value={classFilter}
          onChange={(e) => setClassFilter(e.target.value)}
          className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand-500"
        >
          <option value="">All Accessible Classes</option>
          {classes.map((c) => (
            <option key={c.id} value={c.id}>
              {c.className} - {c.section}
            </option>
          ))}
        </select>
        <button
          type="submit"
          className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold"
        >
          Search
        </button>
      </form>

      {/* Bulk Printable QR Cards View */}
      {bulkPrintMode ? (
        <div className="space-y-4">
          <div className="flex justify-end no-print">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-600 text-white text-sm font-semibold hover:bg-brand-700"
            >
              <Printer className="w-4 h-4" />
              Print All Displayed QR Cards
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 print-card-grid">
            {students.map((s) => {
              const payload = s.qrPayload || `SIH25012:STU:${s.studentUid}`;
              return (
                <div key={s.id} className="bg-white rounded-2xl border-2 border-dashed border-slate-300 p-4 text-center break-inside-avoid">
                  <p className="text-[11px] font-bold uppercase text-brand-700">GramShiksha ID Card</p>
                  <h3 className="font-bold text-slate-900 mt-0.5">{s.fullName}</h3>
                  <p className="text-xs text-slate-600">
                    {s.className}-{s.section} • Roll: <strong>{s.rollNumber}</strong>
                  </p>
                  <div className="my-3 inline-flex p-2 bg-white border border-slate-200 rounded-xl">
                    <QRCodeSVG value={payload} size={120} level="M" />
                  </div>
                  <p className="text-[11px] font-mono text-slate-600">{s.studentUid}</p>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-slate-600 uppercase text-xs">
                <tr>
                  <th className="px-4 py-3">Roll No</th>
                  <th className="px-4 py-3">Student Name</th>
                  <th className="px-4 py-3">Student UID</th>
                  <th className="px-4 py-3">Class</th>
                  <th className="px-4 py-3">Gender</th>
                  <th className="px-4 py-3">Guardian / Contact</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-slate-500">Loading students...</td>
                  </tr>
                ) : students.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-slate-500">No students match your criteria.</td>
                  </tr>
                ) : (
                  students.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-semibold text-slate-900">{s.rollNumber}</td>
                      <td className="px-4 py-3 font-medium text-slate-900">{s.fullName}</td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-600">{s.studentUid}</td>
                      <td className="px-4 py-3">{s.className} - {s.section}</td>
                      <td className="px-4 py-3 text-slate-600">{s.gender}</td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        <div>{s.parentName || '—'}</div>
                        <div className="text-slate-400">{s.contactNumber || ''}</div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setQrStudent(s)}
                            className="p-2 rounded-lg text-brand-700 hover:bg-brand-50"
                            title="View & Print QR Code"
                          >
                            <QrCode className="w-4 h-4" />
                          </button>
                          <Link
                            to={`/students/${s.id}/history`}
                            className="p-2 rounded-lg text-sky-700 hover:bg-sky-50"
                            title="Attendance History"
                          >
                            <History className="w-4 h-4" />
                          </Link>
                          {isAdmin && (
                            <>
                              <Link
                                to={`/students/${s.id}/edit`}
                                className="p-2 rounded-lg text-slate-700 hover:bg-slate-100"
                                title="Edit Student"
                              >
                                <Edit2 className="w-4 h-4" />
                              </Link>
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(s)}
                                className="p-2 rounded-lg text-rose-600 hover:bg-rose-50"
                                title="Delete Student"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <StudentQrModal student={qrStudent} onClose={() => setQrStudent(null)} />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        danger
        title="Delete Student"
        message={`Are you sure you want to delete ${deleteTarget?.fullName} (${deleteTarget?.rollNumber})? Their attendance records will also be removed.`}
        confirmLabel="Delete Student"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
