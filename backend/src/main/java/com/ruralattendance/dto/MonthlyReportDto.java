package com.ruralattendance.dto;

import java.util.List;

public class MonthlyReportDto {
    private int year;
    private int month;
    private Long classId;
    private long totalClassesTracked;
    private long totalStudents;
    private long totalSessions;
    private double overallAttendancePercentage;
    private List<StudentMonthlySummary> studentSummaries;
    private List<ClassMonthlySummary> classSummaries;

    public static class StudentMonthlySummary {
        private Long studentId;
        private String studentUid;
        private String rollNumber;
        private String fullName;
        private Long classId;
        private String className;
        private String section;
        private long totalDays;
        private long presentDays;
        private long absentDays;
        private long lateDays;
        private long excusedDays;
        private double attendancePercentage;

        public Long getStudentId() { return studentId; }
        public void setStudentId(Long studentId) { this.studentId = studentId; }
        public String getStudentUid() { return studentUid; }
        public void setStudentUid(String studentUid) { this.studentUid = studentUid; }
        public String getRollNumber() { return rollNumber; }
        public void setRollNumber(String rollNumber) { this.rollNumber = rollNumber; }
        public String getFullName() { return fullName; }
        public void setFullName(String fullName) { this.fullName = fullName; }
        public Long getClassId() { return classId; }
        public void setClassId(Long classId) { this.classId = classId; }
        public String getClassName() { return className; }
        public void setClassName(String className) { this.className = className; }
        public String getSection() { return section; }
        public void setSection(String section) { this.section = section; }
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
    }

    public static class ClassMonthlySummary {
        private Long classId;
        private String className;
        private String section;
        private long totalStudents;
        private long totalRecords;
        private long presentCount;
        private long absentCount;
        private long lateCount;
        private long excusedCount;
        private double attendancePercentage;

        public Long getClassId() { return classId; }
        public void setClassId(Long classId) { this.classId = classId; }
        public String getClassName() { return className; }
        public void setClassName(String className) { this.className = className; }
        public String getSection() { return section; }
        public void setSection(String section) { this.section = section; }
        public long getTotalStudents() { return totalStudents; }
        public void setTotalStudents(long totalStudents) { this.totalStudents = totalStudents; }
        public long getTotalRecords() { return totalRecords; }
        public void setTotalRecords(long totalRecords) { this.totalRecords = totalRecords; }
        public long getPresentCount() { return presentCount; }
        public void setPresentCount(long presentCount) { this.presentCount = presentCount; }
        public long getAbsentCount() { return absentCount; }
        public void setAbsentCount(long absentCount) { this.absentCount = absentCount; }
        public long getLateCount() { return lateCount; }
        public void setLateCount(long lateCount) { this.lateCount = lateCount; }
        public long getExcusedCount() { return excusedCount; }
        public void setExcusedCount(long excusedCount) { this.excusedCount = excusedCount; }
        public double getAttendancePercentage() { return attendancePercentage; }
        public void setAttendancePercentage(double attendancePercentage) { this.attendancePercentage = attendancePercentage; }
    }

    public int getYear() { return year; }
    public void setYear(int year) { this.year = year; }
    public int getMonth() { return month; }
    public void setMonth(int month) { this.month = month; }
    public Long getClassId() { return classId; }
    public void setClassId(Long classId) { this.classId = classId; }
    public long getTotalClassesTracked() { return totalClassesTracked; }
    public void setTotalClassesTracked(long totalClassesTracked) { this.totalClassesTracked = totalClassesTracked; }
    public long getTotalStudents() { return totalStudents; }
    public void setTotalStudents(long totalStudents) { this.totalStudents = totalStudents; }
    public long getTotalSessions() { return totalSessions; }
    public void setTotalSessions(long totalSessions) { this.totalSessions = totalSessions; }
    public double getOverallAttendancePercentage() { return overallAttendancePercentage; }
    public void setOverallAttendancePercentage(double overallAttendancePercentage) { this.overallAttendancePercentage = overallAttendancePercentage; }
    public List<StudentMonthlySummary> getStudentSummaries() { return studentSummaries; }
    public void setStudentSummaries(List<StudentMonthlySummary> studentSummaries) { this.studentSummaries = studentSummaries; }
    public List<ClassMonthlySummary> getClassSummaries() { return classSummaries; }
    public void setClassSummaries(List<ClassMonthlySummary> classSummaries) { this.classSummaries = classSummaries; }
}
