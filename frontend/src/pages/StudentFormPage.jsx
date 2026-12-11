import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save } from 'lucide-react';
import axiosClient from '../api/axiosClient';
import { useNotification } from '../context/NotificationContext';

export default function StudentFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { success, error } = useNotification();

  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    rollNumber: '',
    fullName: '',
    classId: '',
    section: 'A',
    gender: 'MALE',
    dateOfBirth: '',
    parentName: '',
    contactNumber: '',
    active: true
  });

  useEffect(() => {
    async function init() {
      try {
        const clsRes = await axiosClient.get('/classes');
        setClasses(clsRes.data || []);

        if (isEdit) {
          const stuRes = await axiosClient.get(`/students/${id}`);
          const s = stuRes.data;
          setForm({
            rollNumber: s.rollNumber || '',
            fullName: s.fullName || '',
            classId: String(s.classId || ''),
            section: s.section || 'A',
            gender: s.gender || 'MALE',
            dateOfBirth: s.dateOfBirth || '',
            parentName: s.parentName || '',
            contactNumber: s.contactNumber || '',
            active: s.active ?? true
          });
        } else if (clsRes.data?.length > 0) {
          setForm((prev) => ({
            ...prev,
            classId: String(clsRes.data[0].id),
            section: clsRes.data[0].section
          }));
        }
      } catch (err) {
        error(err.response?.data?.message || 'Failed to load student form data');
      }
    }
    init();
  }, [id, isEdit, error]);

  const handleClassChange = (val) => {
    const selected = classes.find((c) => String(c.id) === val);
    setForm((prev) => ({
      ...prev,
      classId: val,
      section: selected ? selected.section : prev.section
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.rollNumber.trim() || !form.fullName.trim() || !form.classId) {
      error('Roll number, full name, and class are required.');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        ...form,
        classId: Number(form.classId),
        dateOfBirth: form.dateOfBirth || null
      };
      if (isEdit) {
        await axiosClient.put(`/students/${id}`, payload);
        success('Student updated successfully');
      } else {
        await axiosClient.post('/students', payload);
        success('Student added with unique QR code');
      }
      navigate('/students');
    } catch (err) {
      error(err.response?.data?.message || 'Failed to save student');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <div className="flex items-center gap-3">
        <Link to="/students" className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50">
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{isEdit ? 'Edit Student' : 'Add New Student'}</h1>
          <p className="text-sm text-slate-600">
            {isEdit ? 'Update student enrollment details' : 'A unique QR identifier is automatically generated for every student.'}
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Full Name *</label>
            <input
              type="text"
              required
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Roll Number *</label>
            <input
              type="text"
              required
              value={form.rollNumber}
              onChange={(e) => setForm({ ...form, rollNumber: e.target.value })}
              placeholder="e.g. 5A-07"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Class *</label>
            <select
              required
              value={form.classId}
              onChange={(e) => handleClassChange(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand-500"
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
            <label className="block text-sm font-medium text-slate-700 mb-1">Section *</label>
            <input
              type="text"
              required
              value={form.section}
              onChange={(e) => setForm({ ...form, section: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Gender *</label>
            <select
              value={form.gender}
              onChange={(e) => setForm({ ...form, gender: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              <option value="MALE">Male</option>
              <option value="FEMALE">Female</option>
              <option value="OTHER">Other</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Date of Birth</label>
            <input
              type="date"
              value={form.dateOfBirth}
              onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Parent / Guardian Name</label>
            <input
              type="text"
              value={form.parentName}
              onChange={(e) => setForm({ ...form, parentName: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Contact Number</label>
            <input
              type="text"
              value={form.contactNumber}
              onChange={(e) => setForm({ ...form, contactNumber: e.target.value })}
              placeholder="e.g. 9811001100"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
          <Link
            to="/students"
            className="px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-60 text-white text-sm font-semibold"
          >
            <Save className="w-4 h-4" />
            {loading ? 'Saving...' : isEdit ? 'Update Student' : 'Create Student'}
          </button>
        </div>
      </form>
    </div>
  );
}
