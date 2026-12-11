import axiosClient from '../api/axiosClient';
import {
  getAttendanceQueueForSession,
  getCachedStudents,
  getOfflineSessionByUid,
  getOfflineSessions
} from '../offline/db';

/**
 * Loads session metadata, class student roster, and merged attendance records
 * from server (when online) and IndexedDB (offline queue + cached roster).
 */
export async function loadSessionContext(sessionKey) {
  let session = null;
  let serverRecords = [];

  if (navigator.onLine) {
    try {
      const isNumeric = /^\d+$/.test(String(sessionKey));
      if (isNumeric) {
        const res = await axiosClient.get(`/attendance/sessions/${sessionKey}`);
        session = res.data;
      } else {
        const allRes = await axiosClient.get('/attendance/sessions');
        session = (allRes.data || []).find((s) => s.sessionUid === sessionKey) || null;
      }

      if (session?.id) {
        const recRes = await axiosClient.get(`/attendance/sessions/${session.id}/records`);
        serverRecords = recRes.data || [];
      }
    } catch {
      // Fallback to IndexedDB when network fails
    }
  }

  if (!session) {
    session = await getOfflineSessionByUid(sessionKey);
    if (!session && /^\d+$/.test(String(sessionKey))) {
      const allLocal = await getOfflineSessions();
      session = allLocal.find((s) => String(s.id) === String(sessionKey)) || null;
    }
  }

  if (!session) {
    throw new Error('Attendance session not found locally or on server.');
  }

  let students = [];
  if (navigator.onLine) {
    try {
      const stuRes = await axiosClient.get('/students', { params: { classId: session.classId } });
      students = stuRes.data || [];
    } catch {
      students = await getCachedStudents(session.classId);
    }
  } else {
    students = await getCachedStudents(session.classId);
  }

  const localQueue = await getAttendanceQueueForSession(session.sessionUid);

  // Merge server records and local IndexedDB queue records (local pending overrides server if newer/pending)
  const recordByStudentId = new Map();
  for (const r of serverRecords) {
    recordByStudentId.set(Number(r.studentId), { ...r, syncStatus: r.syncStatus || 'SYNCED' });
  }
  for (const q of localQueue) {
    const existing = recordByStudentId.get(Number(q.studentId));
    if (!existing || q.syncStatus !== 'SYNCED') {
      recordByStudentId.set(Number(q.studentId), q);
    }
  }

  return { session, students, recordByStudentId };
}
