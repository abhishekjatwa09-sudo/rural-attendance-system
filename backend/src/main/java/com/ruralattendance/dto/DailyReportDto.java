package com.ruralattendance.dto;

import java.time.LocalDate;
import java.util.List;

public class DailyReportDto {
    private LocalDate date;
    private Long classId;
    private String className;
    private long totalStudents;
    private long presentCount;
    private long absentCount;
    private long lateCount;
    private long excusedCount;
    private long unmarkedCount;
    private double attendancePercentage;
    private List<AttendanceRecordDto> records;

    public LocalDate getDate() { return date; }
    public void setDate(LocalDate date) { this.date = date; }
    public Long getClassId() { return classId; }
    public void setClassId(Long classId) { this.classId = classId; }
    public String getClassName() { return className; }
    public void setClassName(String className) { this.className = className; }
    public long getTotalStudents() { return totalStudents; }
    public void setTotalStudents(long totalStudents) { this.totalStudents = totalStudents; }
    public long getPresentCount() { return presentCount; }
    public void setPresentCount(long presentCount) { this.presentCount = presentCount; }
    public long getAbsentCount() { return absentCount; }
    public void setAbsentCount(long absentCount) { this.absentCount = absentCount; }
    public long getLateCount() { return lateCount; }
    public void setLateCount(long lateCount) { this.lateCount = lateCount; }
    public long getExcusedCount() { return excusedCount; }
    public void setExcusedCount(long excusedCount) { this.excusedCount = excusedCount; }
    public long getUnmarkedCount() { return unmarkedCount; }
    public void setUnmarkedCount(long unmarkedCount) { this.unmarkedCount = unmarkedCount; }
    public double getAttendancePercentage() { return attendancePercentage; }
    public void setAttendancePercentage(double attendancePercentage) { this.attendancePercentage = attendancePercentage; }
    public List<AttendanceRecordDto> getRecords() { return records; }
    public void setRecords(List<AttendanceRecordDto> records) { this.records = records; }
}
