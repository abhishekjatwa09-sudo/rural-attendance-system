import { openDB } from 'idb';

const DB_NAME = 'rural_attendance_offline_db';
const DB_VERSION = 1;

export const SYNC_STATUS = {
  PENDING: 'PENDING',
  SYNCING: 'SYNCING',
  SYNCED: 'SYNCED',
  FAILED: 'FAILED'
};

let dbPromise;

export function getDb() {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('roster_classes')) {
          db.createObjectStore('roster_classes', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('roster_students')) {
          const stuStore = db.createObjectStore('roster_students', { keyPath: 'id' });
          stuStore.createIndex('by_class', 'classId');
          stuStore.createIndex('by_uid', 'studentUid', { unique: true });
        }
        if (!db.objectStoreNames.contains('offline_sessions')) {
          const sesStore = db.createObjectStore('offline_sessions', { keyPath: 'sessionUid' });
          sesStore.createIndex('by_sync_status', 'syncStatus');
          sesStore.createIndex('by_class', 'classId');
        }
        if (!db.objectStoreNames.contains('attendance_queue')) {
          const qStore = db.createObjectStore('attendance_queue', { keyPath: 'recordUid' });
          qStore.createIndex('by_session', 'sessionUid');
          qStore.createIndex('by_sync_status', 'syncStatus');
          qStore.createIndex('by_session_student', ['sessionUid', 'studentId']);
        }
        if (!db.objectStoreNames.contains('sync_meta')) {
          db.createObjectStore('sync_meta', { keyPath: 'key' });
        }
      }
    });
  }
  return dbPromise;
}

export async function saveCachedRoster(classes, students) {
  const db = await getDb();
  const tx = db.transaction(['roster_classes', 'roster_students', 'sync_meta'], 'readwrite');
  await tx.objectStore('roster_classes').clear();
  for (const c of classes) {
    await tx.objectStore('roster_classes').put(c);
  }
  await tx.objectStore('roster_students').clear();
  for (const s of students) {
    await tx.objectStore('roster_students').put(s);
  }
  await tx.objectStore('sync_meta').put({
    key: 'lastRosterSyncAt',
    value: new Date().toISOString(),
    classCount: classes.length,
    studentCount: students.length
  });
  await tx.done;
}

export async function getCachedClasses() {
  const db = await getDb();
  return db.getAll('roster_classes');
}

export async function getCachedStudents(classId = null) {
  const db = await getDb();
  if (classId) {
    return db.getAllFromIndex('roster_students', 'by_class', Number(classId));
  }
  return db.getAll('roster_students');
}

export async function findCachedStudentByUid(studentUid) {
  const db = await getDb();
  return db.getFromIndex('roster_students', 'by_uid', studentUid);
}

export async function putOfflineSession(session) {
  const db = await getDb();
  await db.put('offline_sessions', session);
  return session;
}

export async function getOfflineSessions() {
  const db = await getDb();
  const list = await db.getAll('offline_sessions');
  return list.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
}

export async function getOfflineSessionByUid(sessionUid) {
  const db = await getDb();
  return db.get('offline_sessions', sessionUid);
}

export async function putAttendanceQueueRecord(record) {
  const db = await getDb();
  // Ensure one logical entry per (sessionUid, studentId) so edits replace pending entry cleanly
  const existingForStudent = await db.getAllFromIndex('attendance_queue', 'by_session_student', [
    record.sessionUid,
    record.studentId
  ]);
  for (const old of existingForStudent) {
    if (old.recordUid !== record.recordUid) {
      await db.delete('attendance_queue', old.recordUid);
    }
  }
  await db.put('attendance_queue', record);
  return record;
}

export async function getAttendanceQueueForSession(sessionUid) {
  const db = await getDb();
  return db.getAllFromIndex('attendance_queue', 'by_session', sessionUid);
}

export async function getAllAttendanceQueue() {
  const db = await getDb();
  return db.getAll('attendance_queue');
}

export async function clearSyncedQueueItems() {
  const db = await getDb();
  const tx = db.transaction(['attendance_queue', 'offline_sessions'], 'readwrite');
  const allRecords = await tx.objectStore('attendance_queue').getAll();
  for (const r of allRecords) {
    if (r.syncStatus === SYNC_STATUS.SYNCED) {
      await tx.objectStore('attendance_queue').delete(r.recordUid);
    }
  }
  const allSessions = await tx.objectStore('offline_sessions').getAll();
  for (const s of allSessions) {
    if (s.syncStatus === SYNC_STATUS.SYNCED) {
      await tx.objectStore('offline_sessions').delete(s.sessionUid);
    }
  }
  await tx.done;
}

export async function getMeta(key) {
  const db = await getDb();
  return db.get('sync_meta', key);
}

export async function setMeta(key, value) {
  const db = await getDb();
  return db.put('sync_meta', { key, ...value });
}
