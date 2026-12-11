package com.ruralattendance.controller;

import com.ruralattendance.dto.*;
import com.ruralattendance.service.AttendanceService;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/attendance")
public class AttendanceController {

    private final AttendanceService attendanceService;

    public AttendanceController(AttendanceService attendanceService) {
        this.attendanceService = attendanceService;
    }

    @PostMapping("/sessions")
    public ResponseEntity<SessionDto> createSession(@Valid @RequestBody CreateSessionRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(attendanceService.createSession(request));
    }

    @GetMapping("/sessions")
    public ResponseEntity<List<SessionDto>> getSessions(
            @RequestParam(required = false) Long classId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return ResponseEntity.ok(attendanceService.getSessions(classId, date));
    }

    @GetMapping("/sessions/{id}")
    public ResponseEntity<SessionDto> getSessionById(@PathVariable Long id) {
        return ResponseEntity.ok(attendanceService.getSessionById(id));
    }

    @GetMapping("/sessions/{id}/records")
    public ResponseEntity<List<AttendanceRecordDto>> getSessionRecords(@PathVariable Long id) {
        return ResponseEntity.ok(attendanceService.getSessionRecords(id));
    }

    @PostMapping("/sessions/{id}/submit")
    public ResponseEntity<SessionDto> submitSession(@PathVariable Long id) {
        return ResponseEntity.ok(attendanceService.submitSession(id));
    }

    @PostMapping("/mark")
    public ResponseEntity<AttendanceRecordDto> markAttendance(@Valid @RequestBody MarkAttendanceRequest request) {
        return ResponseEntity.ok(attendanceService.markAttendance(request));
    }

    @PostMapping("/bulk-mark")
    public ResponseEntity<List<AttendanceRecordDto>> bulkMarkAttendance(@Valid @RequestBody BulkMarkAttendanceRequest request) {
        return ResponseEntity.ok(attendanceService.bulkMarkAttendance(request));
    }

    @GetMapping("/by-date")
    public ResponseEntity<List<AttendanceRecordDto>> getAttendanceByDate(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestParam(required = false) Long classId) {
        return ResponseEntity.ok(attendanceService.getAttendanceByDate(date, classId));
    }

    @GetMapping("/by-class/{classId}")
    public ResponseEntity<List<AttendanceRecordDto>> getAttendanceByClass(@PathVariable Long classId) {
        return ResponseEntity.ok(attendanceService.getAttendanceByClass(classId));
    }

    @GetMapping("/student/{studentId}/history")
    public ResponseEntity<StudentHistoryDto> getStudentHistory(@PathVariable Long studentId) {
        return ResponseEntity.ok(attendanceService.getStudentHistory(studentId));
    }

    @PostMapping("/sync")
    public ResponseEntity<OfflineSyncResponse> syncOfflineAttendance(@Valid @RequestBody OfflineSyncRequest request) {
        return ResponseEntity.ok(attendanceService.syncOfflineAttendance(request));
    }
}
