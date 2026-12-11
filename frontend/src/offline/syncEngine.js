import axiosClient from '../api/axiosClient';
import {
  SYNC_STATUS,
  getAllAttendanceQueue,
  getDb,
  getMeta,
  getOfflineSessions,
  putAttendanceQueueRecord,
  putOfflineSession,
  saveCachedRoster,
  setMeta
} from './db';

let syncInFlight = false;

export function generateUid(prefix = 'UID') {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return `${prefix}-${crypto.randomUUID().toUpperCase()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10).toUpperCase()}`;
}

export async function cacheRosterForOffline() {
  const [classesRes, studentsRes] = await Promise.all([
    axiosClient.get('/classes'),
    axiosClient.get('/students')
  ]);
  await saveCachedRoster(classesRes.data || [], studentsRes.data || []);
  return {
    classCount: (classesRes.data || []).length,
    studentCount: (studentsRes.data || []).length
  };
}

export async function createOrUpdateLocalSession(sessionInput, synced = false) {
  const session = {
    sessionUid: sessionInput.sessionUid || generateUid('SES'),
    id: sessionInput.id || null,
    classId: Number(sessionInput.classId),
    className: sessionInput.className || '',
    section: sessionInput.section || '',
    sessionDate: sessionInput.sessionDate,
    mode: sessionInput.mode || 'MANUAL',
    status: sessionInput.status || 'OPEN',
    notes: sessionInput.notes || '',
    createdAt: sessionInput.createdAt || new Date().toISOString(),
    syncStatus: synced ? SYNC_STATUS.SYNCED : SYNC_STATUS.PENDING,
    errorMessage: null
  };
  await putOfflineSession(session);
  return session;
}

export async function queueAttendanceRecord({
  sessionUid,
  student,
  classId,
  attendanceDate,
  status,
  markedMode = 'MANUAL',
  alreadySynced = false
}) {
  const record = {
    recordUid: generateUid('REC'),
    sessionUid,
    studentId: Number(student.id),
    studentUid: student.studentUid,
    studentName: student.fullName,
    rollNumber: student.rollNumber,
    classId: Number(classId),
    attendanceDate,
    status,
    markedMode,
    clientCreatedAt: new Date().toISOString(),
    syncStatus: alreadySynced ? SYNC_STATUS.SYNCED : SYNC_STATUS.PENDING,
    errorMessage: null
  };
  await putAttendanceQueueRecord(record);
  return record;
}

export async function getQueueSummary() {
  const [sessions, records, lastRosterSync, lastAttendanceSync] = await Promise.all([
    getOfflineSessions(),
    getAllAttendanceQueue(),
    getMeta('lastRosterSyncAt'),
    getMeta('lastAttendanceSyncAt')
  ]);

  const counts = {
    pending: 0,
    syncing: 0,
    synced: 0,
    failed: 0,
    pendingSessions: 0
  };

  for (const s of sessions) {
    if (s.syncStatus === SYNC_STATUS.PENDING || s.syncStatus === SYNC_STATUS.FAILED) {
      counts.pendingSessions++;
    }
  }

  for (const r of records) {
    if (r.syncStatus === SYNC_STATUS.PENDING) counts.pending++;
    else if (r.syncStatus === SYNC_STATUS.SYNCING) counts.syncing++;
    else if (r.syncStatus === SYNC_STATUS.SYNCED) counts.synced++;
    else if (r.syncStatus === SYNC_STATUS.FAILED) counts.failed++;
  }

  return {
    ...counts,
    totalQueued: records.length,
    actionableCount: counts.pending + counts.failed + counts.pendingSessions,
    lastRosterSyncAt: lastRosterSync?.value || null,
    lastAttendanceSyncAt: lastAttendanceSync?.value || null
  };
}

/**
 * Synchronizes all PENDING / FAILED sessions and attendance records with Spring Boot backend.
 * Never marks a record SYNCED until server confirmation is received.
 */
export async function syncPendingAttendance({ includeFailed = true } = {}) {
  if (syncInFlight) {
    return { skipped: true, reason: 'Sync already in progress' };
  }
  if (!navigator.onLine) {
    return { skipped: true, reason: 'Device is offline' };
  }
  const token = localStorage.getItem('ras_token');
  if (!token) {
    return { skipped: true, reason: 'Authentication required before sync' };
  }

  syncInFlight = true;
  const db = await getDb();

  try {
    const allSessions = await getOfflineSessions();
    const allRecords = await getAllAttendanceQueue();

    const targetStatuses = includeFailed
      ? [SYNC_STATUS.PENDING, SYNC_STATUS.FAILED]
      : [SYNC_STATUS.PENDING];

    const pendingSessions = allSessions.filter((s) => targetStatuses.includes(s.syncStatus));
    const pendingRecords = allRecords.filter((r) => targetStatuses.includes(r.syncStatus));

    // Also include parent sessions of pending records if not already synced
    const sessionUidsNeeded = new Set(pendingRecords.map((r) => r.sessionUid));
    for (const s of allSessions) {
      if (sessionUidsNeeded.has(s.sessionUid) && !pendingSessions.some((ps) => ps.sessionUid === s.sessionUid)) {
        if (s.syncStatus !== SYNC_STATUS.SYNCED) {
          pendingSessions.push(s);
        }
      }
    }

    if (pendingSessions.length === 0 && pendingRecords.length === 0) {
      return {
        skipped: false,
        synced: 0,
        duplicateIgnored: 0,
        failed: 0,
        message: 'Everything is already synchronized'
      };
    }

    // Mark records as SYNCING in IndexedDB
    for (const r of pendingRecords) {
      await db.put('attendance_queue', { ...r, syncStatus: SYNC_STATUS.SYNCING, errorMessage: null });
    }
    for (const s of pendingSessions) {
      await db.put('offline_sessions', { ...s, syncStatus: SYNC_STATUS.SYNCING, errorMessage: null });
    }

    const payload = {
      sessions: pendingSessions.map((s) => ({
        sessionUid: s.sessionUid,
        classId: s.classId,
        sessionDate: s.sessionDate,
        mode: s.mode,
        status: s.status,
        notes: s.notes || null
      })),
      records: pendingRecords.map((r) => ({
        recordUid: r.recordUid,
        sessionUid: r.sessionUid,
        studentId: r.studentId,
        studentUid: r.studentUid,
        classId: r.classId,
        attendanceDate: r.attendanceDate,
        status: r.status,
        markedMode: r.markedMode,
        clientCreatedAt: r.clientCreatedAt
      }))
    };

    const response = await axiosClient.post('/attendance/sync', payload);
    const data = response.data;

    // Update sessions based on server confirmation
    for (const sRes of data.sessionResults || []) {
      const local = await db.get('offline_sessions', sRes.sessionUid);
      if (!local) continue;
      if (sRes.status === 'SYNCED') {
        await db.put('offline_sessions', {
          ...local,
          id: sRes.serverSessionId || local.id,
          syncStatus: SYNC_STATUS.SYNCED,
          errorMessage: null
        });
      } else {
        await db.put('offline_sessions', {
          ...local,
          syncStatus: SYNC_STATUS.FAILED,
          errorMessage: sRes.message || 'Session sync failed'
        });
      }
    }

    // Update records ONLY after receiving confirmed server status
    for (const rRes of data.recordResults || []) {
      const local = await db.get('attendance_queue', rRes.recordUid);
      if (!local) continue;
      if (rRes.status === 'SYNCED' || rRes.status === 'DUPLICATE_IGNORED') {
        await db.put('attendance_queue', {
          ...local,
          serverRecordId: rRes.serverRecordId || local.serverRecordId,
          syncStatus: SYNC_STATUS.SYNCED,
          errorMessage: rRes.status === 'DUPLICATE_IGNORED' ? 'Duplicate safely ignored by server' : null
        });
      } else {
        await db.put('attendance_queue', {
          ...local,
          syncStatus: SYNC_STATUS.FAILED,
          errorMessage: rRes.message || 'Record sync failed'
        });
      }
    }

    await setMeta('lastAttendanceSyncAt', { value: new Date().toISOString() });

    return {
      skipped: false,
      synced: data.recordsSynced || 0,
      duplicateIgnored: data.recordsDuplicateIgnored || 0,
      failed: data.recordsFailed || 0,
      sessionsSynced: data.sessionsSynced || 0
    };
  } catch (err) {
    // Revert SYNCING items to FAILED so teacher can retry safely
    const currentRecords = await getAllAttendanceQueue();
    for (const r of currentRecords) {
      if (r.syncStatus === SYNC_STATUS.SYNCING) {
        await db.put('attendance_queue', {
          ...r,
          syncStatus: SYNC_STATUS.FAILED,
          errorMessage: err.response?.data?.message || err.message || 'Network/server error during sync'
        });
      }
    }
    const currentSessions = await getOfflineSessions();
    for (const s of currentSessions) {
      if (s.syncStatus === SYNC_STATUS.SYNCING) {
        await db.put('offline_sessions', {
          ...s,
          syncStatus: SYNC_STATUS.FAILED,
          errorMessage: err.response?.data?.message || err.message || 'Network/server error during sync'
        });
      }
    }
    throw err;
  } finally {
    syncInFlight = false;
  }
}
