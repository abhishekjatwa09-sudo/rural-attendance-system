package com.ruralattendance.dto;

import com.ruralattendance.entity.AttendanceMode;
import com.ruralattendance.entity.AttendanceStatus;
import com.ruralattendance.entity.SyncStatus;

import java.time.Instant;
import java.time.LocalDate;

public class AttendanceRecordDto {
    private Long id;
    private String recordUid;
    private Long sessionId;
    private String sessionUid;
    private Long studentId;
    private String studentUid;
    private String studentName;
    private String rollNumber;
    private Long classId;
    private String className;
    private String section;
    private LocalDate attendanceDate;
    private AttendanceStatus status;
    private Long markedById;
    private String markedByName;
    private AttendanceMode markedMode;
    private Instant clientCreatedAt;
    private SyncStatus syncStatus;
    private Instant createdAt;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getRecordUid() { return recordUid; }
    public void setRecordUid(String recordUid) { this.recordUid = recordUid; }
    public Long getSessionId() { return sessionId; }
    public void setSessionId(Long sessionId) { this.sessionId = sessionId; }
    public String getSessionUid() { return sessionUid; }
    public void setSessionUid(String sessionUid) { this.sessionUid = sessionUid; }
    public Long getStudentId() { return studentId; }
    public void setStudentId(Long studentId) { this.studentId = studentId; }
    public String getStudentUid() { return studentUid; }
    public void setStudentUid(String studentUid) { this.studentUid = studentUid; }
    public String getStudentName() { return studentName; }
    public void setStudentName(String studentName) { this.studentName = studentName; }
    public String getRollNumber() { return rollNumber; }
    public void setRollNumber(String rollNumber) { this.rollNumber = rollNumber; }
    public Long getClassId() { return classId; }
    public void setClassId(Long classId) { this.classId = classId; }
    public String getClassName() { return className; }
    public void setClassName(String className) { this.className = className; }
    public String getSection() { return section; }
    public void setSection(String section) { this.section = section; }
    public LocalDate getAttendanceDate() { return attendanceDate; }
    public void setAttendanceDate(LocalDate attendanceDate) { this.attendanceDate = attendanceDate; }
    public AttendanceStatus getStatus() { return status; }
    public void setStatus(AttendanceStatus status) { this.status = status; }
    public Long getMarkedById() { return markedById; }
    public void setMarkedById(Long markedById) { this.markedById = markedById; }
    public String getMarkedByName() { return markedByName; }
    public void setMarkedByName(String markedByName) { this.markedByName = markedByName; }
    public AttendanceMode getMarkedMode() { return markedMode; }
    public void setMarkedMode(AttendanceMode markedMode) { this.markedMode = markedMode; }
    public Instant getClientCreatedAt() { return clientCreatedAt; }
    public void setClientCreatedAt(Instant clientCreatedAt) { this.clientCreatedAt = clientCreatedAt; }
    public SyncStatus getSyncStatus() { return syncStatus; }
    public void setSyncStatus(SyncStatus syncStatus) { this.syncStatus = syncStatus; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}
