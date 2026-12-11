import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Edit2, Trash2, Users, X } from 'lucide-react';
import axiosClient from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';
import { useNotification } from '../context/NotificationContext';
import { getCachedClasses, getCachedStudents } from '../offline/db';
import ConfirmDialog from '../components/ConfirmDialog';

export default function ClassesPage() {
  const { isAdmin } = useAuth();
  const { success, error } = useNotification();

  const [classes, setClasses] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [rosterClass, setRosterClass] = useState(null);
  const [rosterStudents, setRosterStudents] = useState([]);

  const [form, setForm] = useState({
    className: '',
    section: 'A',
    academicYear: '2026-2027',
    roomNumber: '',
    teacherId: ''
  });

  const loadData = async () => {
    setLoading(true);
    try {
      if (navigator.onLine) {
        const clsRes = await axiosClient.get('/classes');
        setClasses(clsRes.data || []);
        if (isAdmin) {
          const tchRes = await axiosClient.get('/teachers');
          setTeachers(tchRes.data || []);
        }
      } else {
        setClasses(await getCachedClasses());
      }
    } catch (err) {
      error(err.response?.data?.message || 'Failed to load classes');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin]);

  const openCreate = () => {
    setEditing(null);
    setForm({ className: '', section: 'A', academicYear: '2026-2027', roomNumber: '', teacherId: '' });
    setModalOpen(true);
  };

  const openEdit = (cls) => {
    setEditing(cls);
    setForm({
      className: cls.className,
      section: cls.section,
      academicYear: cls.academicYear,
      roomNumber: cls.roomNumber || '',
      teacherId: cls.teacherId ? String(cls.teacherId) : ''
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...form,
        teacherId: form.teacherId ? Number(form.teacherId) : null
      };
      if (editing) {
        await axiosClient.put(`/classes/${editing.id}`, payload);
        success('Class updated successfully');
      } else {
        await axiosClient.post('/classes', payload);
        success('Class created successfully');
      }
      setModalOpen(false);
      loadData();
    } catch (err) {
      error(err.response?.data?.message || 'Failed to save class');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await axiosClient.delete(`/classes/${deleteTarget.id}`);
      success(`Deleted ${deleteTarget.className} - ${deleteTarget.section}`);
      setDeleteTarget(null);
      loadData();
    } catch (err) {
      error(err.response?.data?.message || 'Failed to delete class');
      setDeleteTarget(null);
    }
  };

  const viewClassStudents = async (cls) => {
    setRosterClass(cls);
    try {
      if (navigator.onLine) {
        const res = await axiosClient.get('/students', { params: { classId: cls.id } });
        setRosterStudents(res.data || []);
      } else {
        setRosterStudents(await getCachedStudents(cls.id));
      }
    } catch {
      setRosterStudents(await getCachedStudents(cls.id));
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Class Management</h1>
          <p className="text-sm text-slate-600">Create classes, assign class teachers, and inspect class-wise rosters.</p>
        </div>
        {isAdmin && (
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold"
          >
            <Plus className="w-4 h-4" />
            Create Class
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {loading ? (
          <div className="col-span-full bg-white p-8 rounded-2xl border border-slate-200 text-center text-slate-500">
            Loading classes...
          </div>
        ) : classes.length === 0 ? (
          <div className="col-span-full bg-white p-8 rounded-2xl border border-slate-200 text-center text-slate-500">
            No classes available.
          </div>
        ) : (
          classes.map((c) => (
            <div key={c.id} className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">
                      {c.className} - Sec {c.section}
                    </h3>
                    <p className="text-xs text-slate-500">{c.academicYear} • {c.roomNumber || 'No Room Assigned'}</p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-brand-50 text-brand-700">
                    {c.studentCount ?? 0} Students
                  </span>
                </div>
                <div className="mt-3 pt-3 border-t border-slate-100 text-sm">
                  <span className="text-slate-500">Assigned Teacher: </span>
                  <strong className="text-slate-800">{c.teacherName || 'Unassigned'}</strong>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => viewClassStudents(c)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold"
                >
                  <Users className="w-3.5 h-3.5" />
                  View Students
                </button>
                {isAdmin && (
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => openEdit(c)}
                      className="p-2 rounded-lg text-slate-600 hover:bg-slate-100"
                      title="Edit Class"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(c)}
                      className="p-2 rounded-lg text-rose-600 hover:bg-rose-50"
                      title="Delete Class"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Create/Edit Class Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form onSubmit={handleSave} className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">{editing ? 'Edit Class' : 'Create Class'}</h3>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Class Name *</label>
              <input
                type="text"
                required
                value={form.className}
                onChange={(e) => setForm({ ...form, className: e.target.value })}
                placeholder="e.g. Class 9"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Section *</label>
                <input
                  type="text"
                  required
                  value={form.section}
                  onChange={(e) => setForm({ ...form, section: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Room Number</label>
                <input
                  type="text"
                  value={form.roomNumber}
                  onChange={(e) => setForm({ ...form, roomNumber: e.target.value })}
                  placeholder="Room 105"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Academic Year *</label>
              <input
                type="text"
                required
                value={form.academicYear}
                onChange={(e) => setForm({ ...form, academicYear: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Assign Class Teacher</label>
              <select
                value={form.teacherId}
                onChange={(e) => setForm({ ...form, teacherId: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="">-- Unassigned --</option>
                {teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.fullName} ({t.employeeCode})
                  </option>
                ))}
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl border border-slate-300 text-sm">
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-brand-600 text-white text-sm font-semibold hover:bg-brand-700">
                Save Class
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Class Roster Modal */}
      {rosterClass && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[85vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  {rosterClass.className} - Sec {rosterClass.section} Students
                </h3>
                <p className="text-xs text-slate-500">{rosterStudents.length} student(s) enrolled</p>
              </div>
              <button onClick={() => setRosterClass(null)} className="p-1.5 rounded-lg hover:bg-slate-100">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="overflow-y-auto p-5">
              {rosterStudents.length === 0 ? (
                <p className="text-sm text-slate-500 text-center py-6">No students enrolled in this class yet.</p>
              ) : (
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-600">
                    <tr>
                      <th className="px-3 py-2">Roll</th>
                      <th className="px-3 py-2">Name</th>
                      <th className="px-3 py-2">UID</th>
                      <th className="px-3 py-2 text-right">History</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {rosterStudents.map((s) => (
                      <tr key={s.id}>
                        <td className="px-3 py-2 font-semibold">{s.rollNumber}</td>
                        <td className="px-3 py-2">{s.fullName}</td>
                        <td className="px-3 py-2 font-mono text-xs text-slate-500">{s.studentUid}</td>
                        <td className="px-3 py-2 text-right">
                          <Link to={`/students/${s.id}/history`} className="text-brand-700 text-xs font-semibold hover:underline">
                            View History
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        danger
        title="Delete Class"
        message={`Delete ${deleteTarget?.className} - ${deleteTarget?.section}? Classes with enrolled students cannot be deleted.`}
        confirmLabel="Delete"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
