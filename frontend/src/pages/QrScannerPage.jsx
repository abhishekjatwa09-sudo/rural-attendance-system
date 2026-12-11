import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Html5Qrcode } from 'html5-qrcode';
import {
  ArrowLeft,
  Camera,
  CameraOff,
  CheckCircle2,
  AlertTriangle,
  ClipboardCheck,
  CheckSquare,
  QrCode
} from 'lucide-react';
import axiosClient from '../api/axiosClient';
import { useSync } from '../context/SyncContext';
import { useNotification } from '../context/NotificationContext';
import { createOrUpdateLocalSession, queueAttendanceRecord } from '../offline/syncEngine';
import { loadSessionContext } from '../utils/sessionResolver';

export default function QrScannerPage() {
  const { sessionId } = useParams();
  const { isOnline, refreshSummary } = useSync();
  const { success, error } = useNotification();

  const [session, setSession] = useState(null);
  const [students, setStudents] = useState([]);
  const [markedMap, setMarkedMap] = useState({});
  const [scanLogs, setScanLogs] = useState([]);
  const [lastScanned, setLastScanned] = useState(null);
  const [manualPayload, setManualPayload] = useState('');
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');

  const scannerRef = useRef(null);
  const lastCodeTimeRef = useRef({ code: '', ts: 0 });
  const markedRef = useRef({});
  const studentsRef = useRef([]);
  const sessionRef = useRef(null);

  useEffect(() => {
    markedRef.current = markedMap;
  }, [markedMap]);

  useEffect(() => {
    studentsRef.current = students;
  }, [students]);

  useEffect(() => {
    sessionRef.current = session;
  }, [session]);

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const ctx = await loadSessionContext(sessionId);
        if (!active) return;
        setSession(ctx.session);
        setStudents(ctx.students);

        const initial = {};
        const initialLogs = [];
        ctx.recordByStudentId.forEach((rec, stuId) => {
          initial[stuId] = rec;
          initialLogs.push({
            studentName: rec.studentName,
            rollNumber: rec.rollNumber,
            status: rec.status,
            syncStatus: rec.syncStatus,
            time: rec.clientCreatedAt || rec.createdAt || new Date().toISOString()
          });
        });
        setMarkedMap(initial);
        setScanLogs(initialLogs);
      } catch (err) {
        error(err.message || 'Failed to load QR scanner session');
      }
    }
    init();

    return () => {
      active = false;
      stopCamera();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId]);

  const stopCamera = async () => {
    if (scannerRef.current) {
      try {
        if (scannerRef.current.isScanning) {
          await scannerRef.current.stop();
        }
        await scannerRef.current.clear();
      } catch {
        // Ignore cleanup errors
      }
      scannerRef.current = null;
    }
    setCameraActive(false);
  };

  const startCamera = async () => {
    setCameraError('');
    try {
      const html5Qr = new Html5Qrcode('qr-reader-region');
      scannerRef.current = html5Qr;
      await html5Qr.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 240, height: 240 } },
        (decodedText) => handleScannedPayload(decodedText),
        () => {}
      );
      setCameraActive(true);
    } catch (err) {
      setCameraError(
        'Camera access unavailable (requires HTTPS/localhost and camera permission). You can still test or mark via the QR payload input below.'
      );
      setCameraActive(false);
    }
  };

  const handleScannedPayload = async (rawText) => {
    const payload = (rawText || '').trim();
    if (!payload) return;

    // Debounce rapid duplicate camera frames within 2.5s
    const now = Date.now();
    if (lastCodeTimeRef.current.code === payload && now - lastCodeTimeRef.current.ts < 2500) {
      return;
    }
    lastCodeTimeRef.current = { code: payload, ts: now };

    const currentSession = sessionRef.current;
    if (!currentSession) return;

    const uid = payload.startsWith('SIH25012:STU:')
      ? payload.slice('SIH25012:STU:'.length).trim()
      : payload;

    const matchedStudent = studentsRef.current.find(
      (s) => s.studentUid === uid || s.qrPayload === payload
    );

    if (!matchedStudent) {
      const warn = {
        ok: false,
        message: `QR "${uid}" does not belong to ${currentSession.className} - ${currentSession.section}.`
      };
      setLastScanned(warn);
      error(warn.message);
      return;
    }

    if (markedRef.current[matchedStudent.id]) {
      const dupMsg = `Duplicate scan blocked: ${matchedStudent.fullName} (${matchedStudent.rollNumber}) is already marked ${markedRef.current[matchedStudent.id].status}.`;
      setLastScanned({ ok: false, student: matchedStudent, message: dupMsg });
      error(dupMsg);
      return;
    }

    try {
      let savedRecord;
      if (navigator.onLine && currentSession.id) {
        const res = await axiosClient.post('/attendance/mark', {
          sessionId: currentSession.id,
          qrPayload: payload,
          status: 'PRESENT',
          markedMode: 'QR',
          allowUpdate: false
        });
        savedRecord = { ...res.data, syncStatus: 'SYNCED' };
      } else {
        await createOrUpdateLocalSession(currentSession, Boolean(currentSession.id));
        savedRecord = await queueAttendanceRecord({
          sessionUid: currentSession.sessionUid,
          student: matchedStudent,
          classId: currentSession.classId,
          attendanceDate: currentSession.sessionDate,
          status: 'PRESENT',
          markedMode: 'QR',
          alreadySynced: false
        });
        await refreshSummary();
      }

      setMarkedMap((prev) => ({ ...prev, [matchedStudent.id]: savedRecord }));
      setScanLogs((prev) => [
        {
          studentName: matchedStudent.fullName,
          rollNumber: matchedStudent.rollNumber,
          status: 'PRESENT',
          syncStatus: savedRecord.syncStatus,
          time: new Date().toISOString()
        },
        ...prev
      ]);
      setLastScanned({
        ok: true,
        student: matchedStudent,
        syncStatus: savedRecord.syncStatus,
        message: `Marked PRESENT (${savedRecord.syncStatus})`
      });
      success(`${matchedStudent.fullName} marked PRESENT`);
    } catch (err) {
      if (!err.response) {
        // Network dropped mid-scan -> queue offline safely!
        await createOrUpdateLocalSession(currentSession, Boolean(currentSession.id));
        const offlineRec = await queueAttendanceRecord({
          sessionUid: currentSession.sessionUid,
          student: matchedStudent,
          classId: currentSession.classId,
          attendanceDate: currentSession.sessionDate,
          status: 'PRESENT',
          markedMode: 'QR',
          alreadySynced: false
        });
        await refreshSummary();
        setMarkedMap((prev) => ({ ...prev, [matchedStudent.id]: offlineRec }));
        setLastScanned({
          ok: true,
          student: matchedStudent,
          syncStatus: 'PENDING',
          message: 'Saved offline in IndexedDB (PENDING sync)'
        });
        success(`${matchedStudent.fullName} saved offline`);
      } else {
        const msg = err.response?.data?.message || 'Scan failed';
        setLastScanned({ ok: false, student: matchedStudent, message: msg });
        error(msg);
      }
    }
  };

  const handleManualScanSubmit = (e) => {
    e.preventDefault();
    handleScannedPayload(manualPayload);
    setManualPayload('');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link to="/sessions" className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">QR Code Attendance Scanner</h1>
            <p className="text-sm text-slate-600">
              {session ? `${session.className} - Sec ${session.section} • ${session.sessionDate}` : 'Loading...'}
              {' • '}
              <strong>{Object.keys(markedMap).length}</strong> / {students.length} marked
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            to={`/sessions/${session?.sessionUid || sessionId}/manual`}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-sm font-semibold"
          >
            <ClipboardCheck className="w-4 h-4" /> Manual Mode
          </Link>
          <Link
            to={`/sessions/${session?.sessionUid || sessionId}/verify`}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold"
          >
            <CheckSquare className="w-4 h-4" /> Review & Submit
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Scanner Panel */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-slate-900 flex items-center gap-2">
              <QrCode className="w-5 h-5 text-brand-600" />
              Camera QR Scanner
            </h2>
            {!cameraActive ? (
              <button
                type="button"
                onClick={startCamera}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold"
              >
                <Camera className="w-4 h-4" /> Start Camera
              </button>
            ) : (
              <button
                type="button"
                onClick={stopCamera}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold"
              >
                <CameraOff className="w-4 h-4" /> Stop Camera
              </button>
            )}
          </div>

          <div
            id="qr-reader-region"
            className="w-full min-h-[240px] rounded-xl bg-slate-900/5 border-2 border-dashed border-slate-300 flex items-center justify-center overflow-hidden"
          >
            {!cameraActive && (
              <p className="text-xs text-slate-500 px-4 text-center">
                Click "Start Camera" to scan student QR ID cards, or use manual QR payload entry below.
              </p>
            )}
          </div>

          {cameraError && (
            <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 p-3 rounded-xl">
              {cameraError}
            </p>
          )}

          {/* Fallback Manual QR Payload Input & Quick Simulator */}
          <form onSubmit={handleManualScanSubmit} className="space-y-2 pt-2 border-t border-slate-100">
            <label className="block text-xs font-semibold text-slate-600">
              Barcode / USB Scanner or Manual Student QR UID Entry
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={manualPayload}
                onChange={(e) => setManualPayload(e.target.value)}
                placeholder="e.g. SIH25012:STU:STU-2026-0001"
                className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold"
              >
                Scan
              </button>
            </div>

            {students.length > 0 && (
              <div className="pt-2">
                <p className="text-[11px] font-semibold text-slate-500 mb-1.5">Quick Tap-to-Scan (Class Roster):</p>
                <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
                  {students.map((s) => {
                    const isMarked = Boolean(markedMap[s.id]);
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => handleScannedPayload(s.qrPayload || `SIH25012:STU:${s.studentUid}`)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition ${
                          isMarked
                            ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                            : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        {s.rollNumber} • {s.fullName.split(' ')[0]} {isMarked ? '✓' : ''}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </form>
        </div>

        {/* Scan Result & Live Log */}
        <div className="space-y-4">
          {lastScanned && (
            <div
              className={`rounded-2xl p-5 border shadow-sm flex items-start gap-3 ${
                lastScanned.ok
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                  : 'bg-rose-50 border-rose-300 text-rose-900'
              }`}
            >
              {lastScanned.ok ? (
                <CheckCircle2 className="w-6 h-6 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="w-6 h-6 shrink-0 mt-0.5" />
              )}
              <div>
                <h3 className="font-bold text-base">
                  {lastScanned.student ? `${lastScanned.student.fullName} (${lastScanned.student.rollNumber})` : 'Invalid Scan'}
                </h3>
                <p className="text-sm mt-0.5">{lastScanned.message}</p>
                <p className="text-xs opacity-80 mt-1">
                  Connection: {isOnline ? 'Online' : 'Offline (IndexedDB)'}
                </p>
              </div>
            </div>
          )}

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-bold text-slate-900 text-sm">Scanned Students ({scanLogs.length})</h3>
              <span className="text-xs text-slate-500">Latest first</span>
            </div>
            <div className="max-h-96 overflow-y-auto divide-y divide-slate-100">
              {scanLogs.length === 0 ? (
                <p className="p-6 text-sm text-slate-500 text-center">No QR codes scanned in this session yet.</p>
              ) : (
                scanLogs.map((log, idx) => (
                  <div key={`${log.rollNumber}-${idx}`} className="px-5 py-3 flex items-center justify-between text-sm">
                    <div>
                      <p className="font-semibold text-slate-900">
                        {log.rollNumber} • {log.studentName}
                      </p>
                      <p className="text-xs text-slate-500">{new Date(log.time).toLocaleTimeString()}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
                        {log.status}
                      </span>
                      <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                        log.syncStatus === 'SYNCED' ? 'bg-slate-100 text-slate-700' : 'bg-amber-100 text-amber-800'
                      }`}>
                        {log.syncStatus}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
