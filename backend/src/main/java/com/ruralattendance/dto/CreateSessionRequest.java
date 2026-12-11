package com.ruralattendance.dto;

import com.ruralattendance.entity.AttendanceMode;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public class CreateSessionRequest {
    private String sessionUid;

    @NotNull(message = "Class ID is required")
    private Long classId;

    @NotNull(message = "Session date is required")
    private LocalDate sessionDate;

    @NotNull(message = "Attendance mode is required")
    private AttendanceMode mode = AttendanceMode.MANUAL;

    @Size(max = 500)
    private String notes;

    public String getSessionUid() { return sessionUid; }
    public void setSessionUid(String sessionUid) { this.sessionUid = sessionUid; }
    public Long getClassId() { return classId; }
    public void setClassId(Long classId) { this.classId = classId; }
    public LocalDate getSessionDate() { return sessionDate; }
    public void setSessionDate(LocalDate sessionDate) { this.sessionDate = sessionDate; }
    public AttendanceMode getMode() { return mode; }
    public void setMode(AttendanceMode mode) { this.mode = mode; }
    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
}
