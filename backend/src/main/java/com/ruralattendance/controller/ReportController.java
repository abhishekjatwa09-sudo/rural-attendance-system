package com.ruralattendance.controller;

import com.ruralattendance.dto.DailyReportDto;
import com.ruralattendance.dto.DashboardStatsDto;
import com.ruralattendance.dto.MonthlyReportDto;
import com.ruralattendance.dto.StudentHistoryDto;
import com.ruralattendance.service.AttendanceService;
import com.ruralattendance.service.ReportService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/reports")
public class ReportController {

    private final ReportService reportService;
    private final AttendanceService attendanceService;

    public ReportController(ReportService reportService, AttendanceService attendanceService) {
        this.reportService = reportService;
        this.attendanceService = attendanceService;
    }

    @GetMapping("/dashboard")
    public ResponseEntity<DashboardStatsDto> getDashboardStats() {
        return ResponseEntity.ok(reportService.getDashboardStats());
    }

    @GetMapping("/daily")
    public ResponseEntity<DailyReportDto> getDailyReport(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestParam(required = false) Long classId) {
        LocalDate targetDate = date != null ? date : LocalDate.now();
        return ResponseEntity.ok(reportService.getDailyReport(targetDate, classId));
    }

    @GetMapping("/monthly")
    public ResponseEntity<MonthlyReportDto> getMonthlyReport(
            @RequestParam(required = false) Integer year,
            @RequestParam(required = false) Integer month,
            @RequestParam(required = false) Long classId) {
        LocalDate now = LocalDate.now();
        int targetYear = year != null ? year : now.getYear();
        int targetMonth = month != null ? month : now.getMonthValue();
        return ResponseEntity.ok(reportService.getMonthlyReport(targetYear, targetMonth, classId));
    }

    @GetMapping("/student/{studentId}")
    public ResponseEntity<StudentHistoryDto> getStudentReport(@PathVariable Long studentId) {
        return ResponseEntity.ok(attendanceService.getStudentHistory(studentId));
    }

    @GetMapping("/class-summary")
    public ResponseEntity<List<MonthlyReportDto.ClassMonthlySummary>> getClassSummary(
            @RequestParam(required = false) Integer year,
            @RequestParam(required = false) Integer month,
            @RequestParam(required = false) Long classId) {
        LocalDate now = LocalDate.now();
        int targetYear = year != null ? year : now.getYear();
        int targetMonth = month != null ? month : now.getMonthValue();
        return ResponseEntity.ok(reportService.getMonthlyReport(targetYear, targetMonth, classId).getClassSummaries());
    }
}
