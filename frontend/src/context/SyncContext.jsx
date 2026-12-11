import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  cacheRosterForOffline,
  getQueueSummary,
  syncPendingAttendance
} from '../offline/syncEngine';
import { useAuth } from './AuthContext';
import { useNotification } from './NotificationContext';

const SyncContext = createContext(null);

export function SyncProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const { success, error, info } = useNotification();

  const [isOnline, setIsOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [summary, setSummary] = useState({
    pending: 0,
    syncing: 0,
    synced: 0,
    failed: 0,
    pendingSessions: 0,
    totalQueued: 0,
    actionableCount: 0,
    lastRosterSyncAt: null,
    lastAttendanceSyncAt: null
  });

  const refreshSummary = useCallback(async () => {
    try {
      const s = await getQueueSummary();
      setSummary(s);
      return s;
    } catch {
      return null;
    }
  }, []);

  const triggerSync = useCallback(async ({ silent = false } = {}) => {
    if (!navigator.onLine) {
      if (!silent) info('Device is currently offline. Records remain safely stored in IndexedDB.');
      return null;
    }
    if (!localStorage.getItem('ras_token')) {
      return null;
    }

    setIsSyncing(true);
    try {
      const result = await syncPendingAttendance({ includeFailed: true });
      await refreshSummary();

      if (result && !result.skipped) {
        const totalProcessed = (result.synced || 0) + (result.duplicateIgnored || 0);
        if (result.failed > 0) {
          error(`Sync completed with issues: ${result.synced} synced, ${result.failed} failed. Check Sync Queue to retry.`);
        } else if (totalProcessed > 0 || (result.sessionsSynced || 0) > 0) {
          success(`Synced ${result.synced} attendance record(s) with server${result.duplicateIgnored ? ` (${result.duplicateIgnored} duplicate skipped)` : ''}.`);
        } else if (!silent) {
          info('All attendance records are already synchronized.');
        }
      }
      return result;
    } catch (err) {
      await refreshSummary();
      if (!silent) {
        error(err.response?.data?.message || 'Sync failed. Pending records remain saved locally and will retry.');
      }
      return null;
    } finally {
      setIsSyncing(false);
    }
  }, [refreshSummary, success, error, info]);

  const refreshOfflineRoster = useCallback(async ({ silent = false } = {}) => {
    if (!navigator.onLine || !isAuthenticated) return null;
    try {
      const counts = await cacheRosterForOffline();
      await refreshSummary();
      if (!silent) {
        success(`Cached ${counts.classCount} classes and ${counts.studentCount} students for offline attendance.`);
      }
      return counts;
    } catch {
      if (!silent) error('Failed to refresh offline roster cache.');
      return null;
    }
  }, [isAuthenticated, refreshSummary, success, error]);

  useEffect(() => {
    refreshSummary();
  }, [refreshSummary]);

  useEffect(() => {
    const handleOnline = async () => {
      setIsOnline(true);
      if (isAuthenticated) {
        const current = await refreshSummary();
        if (current && current.actionableCount > 0) {
          info('Internet restored! Automatically synchronizing pending offline attendance...');
          await triggerSync({ silent: false });
        }
        cacheRosterForOffline().then(refreshSummary).catch(() => {});
      }
    };

    const handleOffline = () => {
      setIsOnline(false);
      info('You are offline. Attendance will be saved locally in IndexedDB and synced automatically when online.');
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [isAuthenticated, refreshSummary, triggerSync, info]);

  // Also auto-sync on app load if online & pending items exist
  useEffect(() => {
    if (isAuthenticated && isOnline) {
      refreshSummary().then((s) => {
        if (s && s.actionableCount > 0) {
          triggerSync({ silent: true });
        }
      });
    }
  }, [isAuthenticated, isOnline, refreshSummary, triggerSync]);

  return (
    <SyncContext.Provider
      value={{
        isOnline,
        isSyncing,
        summary,
        refreshSummary,
        triggerSync,
        refreshOfflineRoster
      }}
    >
      {children}
    </SyncContext.Provider>
  );
}

export function useSync() {
  const ctx = useContext(SyncContext);
  if (!ctx) throw new Error('useSync must be used within SyncProvider');
  return ctx;
}
