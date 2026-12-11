package com.ruralattendance.dto;

import com.ruralattendance.entity.AttendanceMode;
import com.ruralattendance.entity.AttendanceStatus;
import jakarta.validation.constraints.NotNull;

import java.time.Instant;

public class MarkAttendanceRequest {
    private String recordUid;

    @NotNull(message = "Session ID is required")
    private Long sessionId;

    private Long studentId;
    private String studentUid;
    private String qrPayload;

    @NotNull(message = "Attendance status is required")
    private AttendanceStatus status = AttendanceStatus.PRESENT;

    private AttendanceMode markedMode = AttendanceMode.MANUAL;
    private Instant clientCreatedAt;
    private boolean allowUpdate = true;

    public String getRecordUid() { return recordUid; }
    public void setRecordUid(String recordUid) { this.recordUid = recordUid; }
    public Long getSessionId() { return sessionId; }
    public void setSessionId(Long sessionId) { this.sessionId = sessionId; }
    public Long getStudentId() { return studentId; }
    public void setStudentId(Long studentId) { this.studentId = studentId; }
    public String getStudentUid() { return studentUid; }
    public void setStudentUid(String studentUid) { this.studentUid = studentUid; }
    public String getQrPayload() { return qrPayload; }
    public void setQrPayload(String qrPayload) { this.qrPayload = qrPayload; }
    public AttendanceStatus getStatus() { return status; }
    public void setStatus(AttendanceStatus status) { this.status = status; }
    public AttendanceMode getMarkedMode() { return markedMode; }
    public void setMarkedMode(AttendanceMode markedMode) { this.markedMode = markedMode; }
    public Instant getClientCreatedAt() { return clientCreatedAt; }
    public void setClientCreatedAt(Instant clientCreatedAt) { this.clientCreatedAt = clientCreatedAt; }
    public boolean isAllowUpdate() { return allowUpdate; }
    public void setAllowUpdate(boolean allowUpdate) { this.allowUpdate = allowUpdate; }
}
