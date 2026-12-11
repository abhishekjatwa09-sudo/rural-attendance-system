package com.ruralattendance.dto;

import java.util.List;

public class DashboardStatsDto {
    private long totalStudents;
    private long totalClasses;
    private long totalTeachers;
    private long todaySessionsCount;
    private long todayPresentCount;
    private long todayAbsentCount;
    private double todayAttendancePercentage;
    private List<SessionDto> recentSessions;

    public long getTotalStudents() { return totalStudents; }
    public void setTotalStudents(long totalStudents) { this.totalStudents = totalStudents; }
    public long getTotalClasses() { return totalClasses; }
    public void setTotalClasses(long totalClasses) { this.totalClasses = totalClasses; }
    public long getTotalTeachers() { return totalTeachers; }
    public void setTotalTeachers(long totalTeachers) { this.totalTeachers = totalTeachers; }
    public long getTodaySessionsCount() { return todaySessionsCount; }
    public void setTodaySessionsCount(long todaySessionsCount) { this.todaySessionsCount = todaySessionsCount; }
    public long getTodayPresentCount() { return todayPresentCount; }
    public void setTodayPresentCount(long todayPresentCount) { this.todayPresentCount = todayPresentCount; }
    public long getTodayAbsentCount() { return todayAbsentCount; }
    public void setTodayAbsentCount(long todayAbsentCount) { this.todayAbsentCount = todayAbsentCount; }
    public double getTodayAttendancePercentage() { return todayAttendancePercentage; }
    public void setTodayAttendancePercentage(double todayAttendancePercentage) { this.todayAttendancePercentage = todayAttendancePercentage; }
    public List<SessionDto> getRecentSessions() { return recentSessions; }
    public void setRecentSessions(List<SessionDto> recentSessions) { this.recentSessions = recentSessions; }
}
