package com.ruralattendance.dto;

import com.ruralattendance.entity.AttendanceMode;
import com.ruralattendance.entity.SessionStatus;

import java.time.Instant;
import java.time.LocalDate;

public class SessionDto {
    private Long id;
    private String sessionUid;
    private Long classId;
    private String className;
    private String section;
    private Long teacherId;
    private String teacherName;
    private LocalDate sessionDate;
    private AttendanceMode mode;
    private SessionStatus status;
    private String notes;
    private long markedCount;
    private long totalStudents;
    private Instant createdAt;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getSessionUid() { return sessionUid; }
    public void setSessionUid(String sessionUid) { this.sessionUid = sessionUid; }
    public Long getClassId() { return classId; }
    public void setClassId(Long classId) { this.classId = classId; }
    public String getClassName() { return className; }
    public void setClassName(String className) { this.className = className; }
    public String getSection() { return section; }
    public void setSection(String section) { this.section = section; }
    public Long getTeacherId() { return teacherId; }
    public void setTeacherId(Long teacherId) { this.teacherId = teacherId; }
    public String getTeacherName() { return teacherName; }
    public void setTeacherName(String teacherName) { this.teacherName = teacherName; }
    public LocalDate getSessionDate() { return sessionDate; }
    public void setSessionDate(LocalDate sessionDate) { this.sessionDate = sessionDate; }
    public AttendanceMode getMode() { return mode; }
    public void setMode(AttendanceMode mode) { this.mode = mode; }
    public SessionStatus getStatus() { return status; }
    public void setStatus(SessionStatus status) { this.status = status; }
    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
    public long getMarkedCount() { return markedCount; }
    public void setMarkedCount(long markedCount) { this.markedCount = markedCount; }
    public long getTotalStudents() { return totalStudents; }
    public void setTotalStudents(long totalStudents) { this.totalStudents = totalStudents; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}
