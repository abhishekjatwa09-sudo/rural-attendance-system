package com.ruralattendance.dto;

import com.ruralattendance.entity.AttendanceMode;
import com.ruralattendance.entity.AttendanceStatus;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

import java.util.List;

public class BulkMarkAttendanceRequest {
    @NotNull(message = "Session ID is required")
    private Long sessionId;

    @NotEmpty(message = "Entries cannot be empty")
    @Valid
    private List<Entry> entries;

    private boolean submitSession = false;

    public static class Entry {
        @NotNull(message = "Student ID is required")
        private Long studentId;
        @NotNull(message = "Status is required")
        private AttendanceStatus status;
        private AttendanceMode markedMode = AttendanceMode.MANUAL;
        private String recordUid;

        public Long getStudentId() { return studentId; }
        public void setStudentId(Long studentId) { this.studentId = studentId; }
        public AttendanceStatus getStatus() { return status; }
        public void setStatus(AttendanceStatus status) { this.status = status; }
        public AttendanceMode getMarkedMode() { return markedMode; }
        public void setMarkedMode(AttendanceMode markedMode) { this.markedMode = markedMode; }
        public String getRecordUid() { return recordUid; }
        public void setRecordUid(String recordUid) { this.recordUid = recordUid; }
    }

    public Long getSessionId() { return sessionId; }
    public void setSessionId(Long sessionId) { this.sessionId = sessionId; }
    public List<Entry> getEntries() { return entries; }
    public void setEntries(List<Entry> entries) { this.entries = entries; }
    public boolean isSubmitSession() { return submitSession; }
    public void setSubmitSession(boolean submitSession) { this.submitSession = submitSession; }
}
