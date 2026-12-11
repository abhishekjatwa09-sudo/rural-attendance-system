package com.ruralattendance.dto;

import java.util.List;

public class StudentHistoryDto {
    private StudentDto student;
    private long totalDays;
    private long presentDays;
    private long absentDays;
    private long lateDays;
    private long excusedDays;
    private double attendancePercentage;
    private List<AttendanceRecordDto> history;

    public StudentDto getStudent() { return student; }
    public void setStudent(StudentDto student) { this.student = student; }
    public long getTotalDays() { return totalDays; }
    public void setTotalDays(long totalDays) { this.totalDays = totalDays; }
    public long getPresentDays() { return presentDays; }
    public void setPresentDays(long presentDays) { this.presentDays = presentDays; }
    public long getAbsentDays() { return absentDays; }
    public void setAbsentDays(long absentDays) { this.absentDays = absentDays; }
    public long getLateDays() { return lateDays; }
    public void setLateDays(long lateDays) { this.lateDays = lateDays; }
    public long getExcusedDays() { return excusedDays; }
    public void setExcusedDays(long excusedDays) { this.excusedDays = excusedDays; }
    public double getAttendancePercentage() { return attendancePercentage; }
    public void setAttendancePercentage(double attendancePercentage) { this.attendancePercentage = attendancePercentage; }
    public List<AttendanceRecordDto> getHistory() { return history; }
    public void setHistory(List<AttendanceRecordDto> history) { this.history = history; }
}
