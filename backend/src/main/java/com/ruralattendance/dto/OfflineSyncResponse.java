package com.ruralattendance.dto;

import java.util.ArrayList;
import java.util.List;

public class OfflineSyncResponse {
    private int totalSessionsReceived;
    private int sessionsSynced;
    private int totalRecordsReceived;
    private int recordsSynced;
    private int recordsDuplicateIgnored;
    private int recordsFailed;
    private List<SessionSyncResult> sessionResults = new ArrayList<>();
    private List<RecordSyncResult> recordResults = new ArrayList<>();

    public static class SessionSyncResult {
        private String sessionUid;
        private Long serverSessionId;
        private String status; // SYNCED | FAILED
        private String message;

        public SessionSyncResult() {}
        public SessionSyncResult(String sessionUid, Long serverSessionId, String status, String message) {
            this.sessionUid = sessionUid;
            this.serverSessionId = serverSessionId;
            this.status = status;
            this.message = message;
        }

        public String getSessionUid() { return sessionUid; }
        public Long getServerSessionId() { return serverSessionId; }
        public String getStatus() { return status; }
        public String getMessage() { return message; }
    }

    public static class RecordSyncResult {
        private String recordUid;
        private Long serverRecordId;
        private String status; // SYNCED | DUPLICATE_IGNORED | FAILED
        private String message;

        public RecordSyncResult() {}
        public RecordSyncResult(String recordUid, Long serverRecordId, String status, String message) {
            this.recordUid = recordUid;
            this.serverRecordId = serverRecordId;
            this.status = status;
            this.message = message;
        }

        public String getRecordUid() { return recordUid; }
        public Long getServerRecordId() { return serverRecordId; }
        public String getStatus() { return status; }
        public String getMessage() { return message; }
    }

    public int getTotalSessionsReceived() { return totalSessionsReceived; }
    public void setTotalSessionsReceived(int totalSessionsReceived) { this.totalSessionsReceived = totalSessionsReceived; }
    public int getSessionsSynced() { return sessionsSynced; }
    public void setSessionsSynced(int sessionsSynced) { this.sessionsSynced = sessionsSynced; }
    public int getTotalRecordsReceived() { return totalRecordsReceived; }
    public void setTotalRecordsReceived(int totalRecordsReceived) { this.totalRecordsReceived = totalRecordsReceived; }
    public int getRecordsSynced() { return recordsSynced; }
    public void setRecordsSynced(int recordsSynced) { this.recordsSynced = recordsSynced; }
    public int getRecordsDuplicateIgnored() { return recordsDuplicateIgnored; }
    public void setRecordsDuplicateIgnored(int recordsDuplicateIgnored) { this.recordsDuplicateIgnored = recordsDuplicateIgnored; }
    public int getRecordsFailed() { return recordsFailed; }
    public void setRecordsFailed(int recordsFailed) { this.recordsFailed = recordsFailed; }
    public List<SessionSyncResult> getSessionResults() { return sessionResults; }
    public void setSessionResults(List<SessionSyncResult> sessionResults) { this.sessionResults = sessionResults; }
    public List<RecordSyncResult> getRecordResults() { return recordResults; }
    public void setRecordResults(List<RecordSyncResult> recordResults) { this.recordResults = recordResults; }
}
