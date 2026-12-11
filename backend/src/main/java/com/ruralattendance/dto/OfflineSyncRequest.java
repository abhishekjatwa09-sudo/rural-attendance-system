package com.ruralattendance.dto;

import com.ruralattendance.entity.AttendanceMode;
import com.ruralattendance.entity.AttendanceStatus;
import com.ruralattendance.entity.SessionStatus;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

public class OfflineSyncRequest {

    @Valid
    private List<OfflineSessionItem> sessions = new ArrayList<>();

    @Valid
    private List<OfflineRecordItem> records = new ArrayList<>();

    public static class OfflineSessionItem {
        @NotBlank(message = "sessionUid is required")
        private String sessionUid;
        @NotNull(message = "classId is required")
        private Long classId;
        @NotNull(message = "sessionDate is required")
        private LocalDate sessionDate;
        private AttendanceMode mode = AttendanceMode.MANUAL;
        private SessionStatus status = SessionStatus.OPEN;
        private String notes;

        public String getSessionUid() { return sessionUid; }
        public void setSessionUid(String sessionUid) { this.sessionUid = sessionUid; }
        public Long getClassId() { return classId; }
        public void setClassId(Long classId) { this.classId = classId; }
        public LocalDate getSessionDate() { return sessionDate; }
        public void setSessionDate(LocalDate sessionDate) { this.sessionDate = sessionDate; }
        public AttendanceMode getMode() { return mode; }
        public void setMode(AttendanceMode mode) { this.mode = mode; }
        public SessionStatus getStatus() { return status; }
        public void setStatus(SessionStatus status) { this.status = status; }
        public String getNotes() { return notes; }
        public void setNotes(String notes) { this.notes = notes; }
    }

    public static class OfflineRecordItem {
        @NotBlank(message = "recordUid is required")
        private String recordUid;
        @NotBlank(message = "sessionUid is required")
        private String sessionUid;
        private Long studentId;
        private String studentUid;
        @NotNull(message = "classId is required")
        private Long classId;
        @NotNull(message = "attendanceDate is required")
        private LocalDate attendanceDate;
        @NotNull(message = "status is required")
        private AttendanceStatus status;
        private AttendanceMode markedMode = AttendanceMode.MANUAL;
        private Instant clientCreatedAt;

        public String getRecordUid() { return recordUid; }
        public void setRecordUid(String recordUid) { this.recordUid = recordUid; }
        public String getSessionUid() { return sessionUid; }
        public void setSessionUid(String sessionUid) { this.sessionUid = sessionUid; }
        public Long getStudentId() { return studentId; }
        public void setStudentId(Long studentId) { this.studentId = studentId; }
        public String getStudentUid() { return studentUid; }
        public void setStudentUid(String studentUid) { this.studentUid = studentUid; }
        public Long getClassId() { return classId; }
        public void setClassId(Long classId) { this.classId = classId; }
        public LocalDate getAttendanceDate() { return attendanceDate; }
        public void setAttendanceDate(LocalDate attendanceDate) { this.attendanceDate = attendanceDate; }
        public AttendanceStatus getStatus() { return status; }
        public void setStatus(AttendanceStatus status) { this.status = status; }
        public AttendanceMode getMarkedMode() { return markedMode; }
        public void setMarkedMode(AttendanceMode markedMode) { this.markedMode = markedMode; }
        public Instant getClientCreatedAt() { return clientCreatedAt; }
        public void setClientCreatedAt(Instant clientCreatedAt) { this.clientCreatedAt = clientCreatedAt; }
    }

    public List<OfflineSessionItem> getSessions() { return sessions; }
    public void setSessions(List<OfflineSessionItem> sessions) { this.sessions = sessions; }
    public List<OfflineRecordItem> getRecords() { return records; }
    public void setRecords(List<OfflineRecordItem> records) { this.records = records; }
}
