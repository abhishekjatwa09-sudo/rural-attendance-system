package com.ruralattendance.service;

import com.ruralattendance.dto.*;
import com.ruralattendance.entity.*;
import com.ruralattendance.exception.ForbiddenActionException;
import com.ruralattendance.exception.ResourceNotFoundException;
import com.ruralattendance.repository.*;
import com.ruralattendance.security.SecurityUtils;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.YearMonth;
import java.util.*;

@Service
public class ReportService {

    private final AttendanceRecordRepository recordRepository;
    private final AttendanceSessionRepository sessionRepository;
    private final StudentRepository studentRepository;
    private final SchoolClassRepository classRepository;
    private final TeacherRepository teacherRepository;
    private final AttendanceService attendanceService;
    private final SecurityUtils securityUtils;

    public ReportService(
            AttendanceRecordRepository recordRepository,
            AttendanceSessionRepository sessionRepository,
            StudentRepository studentRepository,
            SchoolClassRepository classRepository,
            TeacherRepository teacherRepository,
            AttendanceService attendanceService,
            SecurityUtils securityUtils) {
        this.recordRepository = recordRepository;
        this.sessionRepository = sessionRepository;
        this.studentRepository = studentRepository;
        this.classRepository = classRepository;
        this.teacherRepository = teacherRepository;
        this.attendanceService = attendanceService;
        this.securityUtils = securityUtils;
    }

    @Transactional(readOnly = true)
    public DashboardStatsDto getDashboardStats() {
        User currentUser = securityUtils.getCurrentUser();
        LocalDate today = LocalDate.now();
        DashboardStatsDto stats = new DashboardStatsDto();

        if (currentUser.getRole() == Role.ADMIN) {
            stats.setTotalStudents(studentRepository.countByActiveTrue());
            stats.setTotalClasses(classRepository.count());
            stats.setTotalTeachers(teacherRepository.count());

            List<AttendanceSession> todaySessions = sessionRepository.findBySessionDateOrderByIdDesc(today);
            stats.setTodaySessionsCount(todaySessions.size());

            List<AttendanceRecord> todayRecords = recordRepository.findByAttendanceDateOrderBySchoolClassIdAscStudentRollNumberAsc(today);
            populateTodayStats(stats, todayRecords);

            List<SessionDto> recent = sessionRepository.findAllByOrderBySessionDateDescIdDesc()
                    .stream().limit(6).map(attendanceService::toSessionDto).toList();
            stats.setRecentSessions(recent);
        } else {
            List<Long> assignedIds = attendanceService.getAssignedClassIdsForUser(currentUser);
            stats.setTotalClasses(assignedIds.size());
            stats.setTotalTeachers(1);

            if (assignedIds.isEmpty()) {
                stats.setTotalStudents(0);
                stats.setTodaySessionsCount(0);
                stats.setRecentSessions(List.of());
                return stats;
            }

            List<Student> assignedStudents = studentRepository.findBySchoolClassIdInOrderBySchoolClassIdAscRollNumberAsc(assignedIds);
            stats.setTotalStudents(assignedStudents.stream().filter(Student::isActive).count());

            List<AttendanceSession> teacherSessions = sessionRepository.findBySchoolClassIdInOrderBySessionDateDescIdDesc(assignedIds);
            stats.setTodaySessionsCount(teacherSessions.stream().filter(s -> today.equals(s.getSessionDate())).count());

            List<AttendanceRecord> todayRecords = recordRepository
                    .findByAttendanceDateAndSchoolClassIdInOrderBySchoolClassIdAscStudentRollNumberAsc(today, assignedIds);
            populateTodayStats(stats, todayRecords);

            stats.setRecentSessions(teacherSessions.stream().limit(6).map(attendanceService::toSessionDto).toList());
        }
        return stats;
    }

    @Transactional(readOnly = true)
    public DailyReportDto getDailyReport(LocalDate date, Long classId) {
        User currentUser = securityUtils.getCurrentUser();
        List<SchoolClass> scopedClasses = resolveScopedClasses(currentUser, classId);
        List<Long> scopedClassIds = scopedClasses.stream().map(SchoolClass::getId).toList();

        DailyReportDto report = new DailyReportDto();
        report.setDate(date);
        report.setClassId(classId);

        if (classId != null && !scopedClasses.isEmpty()) {
            SchoolClass sc = scopedClasses.get(0);
            report.setClassName(sc.getClassName() + " - " + sc.getSection());
        } else {
            report.setClassName("All Accessible Classes");
        }

        if (scopedClassIds.isEmpty()) {
            report.setRecords(List.of());
            return report;
        }

        long totalStudents = scopedClassIds.stream()
                .mapToLong(studentRepository::countBySchoolClassId)
                .sum();
        List<AttendanceRecord> records = (classId != null)
                ? recordRepository.findByAttendanceDateAndSchoolClassIdOrderByStudentRollNumberAsc(date, classId)
                : recordRepository.findByAttendanceDateAndSchoolClassIdInOrderBySchoolClassIdAscStudentRollNumberAsc(date, scopedClassIds);

        long present = records.stream().filter(r -> r.getStatus() == AttendanceStatus.PRESENT).count();
        long absent = records.stream().filter(r -> r.getStatus() == AttendanceStatus.ABSENT).count();
        long late = records.stream().filter(r -> r.getStatus() == AttendanceStatus.LATE).count();
        long excused = records.stream().filter(r -> r.getStatus() == AttendanceStatus.EXCUSED).count();
        long marked = records.size();

        report.setTotalStudents(totalStudents);
        report.setPresentCount(present);
        report.setAbsentCount(absent);
        report.setLateCount(late);
        report.setExcusedCount(excused);
        report.setUnmarkedCount(Math.max(0, totalStudents - marked));

        long denominator = marked > 0 ? marked : totalStudents;
        double pct = denominator == 0 ? 0.0 : Math.round(((present + late) * 1000.0) / denominator) / 10.0;
        report.setAttendancePercentage(pct);
        report.setRecords(records.stream().map(attendanceService::toRecordDto).toList());
        return report;
    }

    @Transactional(readOnly = true)
    public MonthlyReportDto getMonthlyReport(int year, int month, Long classId) {
        User currentUser = securityUtils.getCurrentUser();
        YearMonth ym = YearMonth.of(year, month);
        LocalDate start = ym.atDay(1);
        LocalDate end = ym.atEndOfMonth();

        List<SchoolClass> scopedClasses = resolveScopedClasses(currentUser, classId);
        List<Long> scopedClassIds = scopedClasses.stream().map(SchoolClass::getId).toList();

        MonthlyReportDto report = new MonthlyReportDto();
        report.setYear(year);
        report.setMonth(month);
        report.setClassId(classId);

        if (scopedClassIds.isEmpty()) {
            report.setStudentSummaries(List.of());
            report.setClassSummaries(List.of());
            return report;
        }

        List<Student> students = (classId != null)
                ? studentRepository.findBySchoolClassIdOrderByRollNumberAsc(classId)
                : studentRepository.findBySchoolClassIdInOrderBySchoolClassIdAscRollNumberAsc(scopedClassIds);

        List<AttendanceRecord> records = (classId != null)
                ? recordRepository.findByAttendanceDateBetweenAndSchoolClassIdOrderByAttendanceDateAsc(start, end, classId)
                : recordRepository.findByAttendanceDateBetweenAndSchoolClassIdInOrderByAttendanceDateAsc(start, end, scopedClassIds);

        Map<Long, List<AttendanceRecord>> recordsByStudent = new HashMap<>();
        Map<Long, List<AttendanceRecord>> recordsByClass = new HashMap<>();
        Set<Long> sessionIds = new HashSet<>();

        for (AttendanceRecord r : records) {
            recordsByStudent.computeIfAbsent(r.getStudent().getId(), k -> new ArrayList<>()).add(r);
            recordsByClass.computeIfAbsent(r.getSchoolClass().getId(), k -> new ArrayList<>()).add(r);
            sessionIds.add(r.getSession().getId());
        }

        List<MonthlyReportDto.StudentMonthlySummary> studentSummaries = new ArrayList<>();
        for (Student s : students) {
            List<AttendanceRecord> sRecs = recordsByStudent.getOrDefault(s.getId(), List.of());
            long totalDays = sRecs.size();
            long present = sRecs.stream().filter(r -> r.getStatus() == AttendanceStatus.PRESENT).count();
            long absent = sRecs.stream().filter(r -> r.getStatus() == AttendanceStatus.ABSENT).count();
            long late = sRecs.stream().filter(r -> r.getStatus() == AttendanceStatus.LATE).count();
            long excused = sRecs.stream().filter(r -> r.getStatus() == AttendanceStatus.EXCUSED).count();
            double pct = totalDays == 0 ? 0.0 : Math.round(((present + late) * 1000.0) / totalDays) / 10.0;

            MonthlyReportDto.StudentMonthlySummary item = new MonthlyReportDto.StudentMonthlySummary();
            item.setStudentId(s.getId());
            item.setStudentUid(s.getStudentUid());
            item.setRollNumber(s.getRollNumber());
            item.setFullName(s.getFullName());
            item.setClassId(s.getSchoolClass().getId());
            item.setClassName(s.getSchoolClass().getClassName());
            item.setSection(s.getSection());
            item.setTotalDays(totalDays);
            item.setPresentDays(present);
            item.setAbsentDays(absent);
            item.setLateDays(late);
            item.setExcusedDays(excused);
            item.setAttendancePercentage(pct);
            studentSummaries.add(item);
        }

        List<MonthlyReportDto.ClassMonthlySummary> classSummaries = new ArrayList<>();
        for (SchoolClass sc : scopedClasses) {
            List<AttendanceRecord> cRecs = recordsByClass.getOrDefault(sc.getId(), List.of());
            long totalRecs = cRecs.size();
            long present = cRecs.stream().filter(r -> r.getStatus() == AttendanceStatus.PRESENT).count();
            long absent = cRecs.stream().filter(r -> r.getStatus() == AttendanceStatus.ABSENT).count();
            long late = cRecs.stream().filter(r -> r.getStatus() == AttendanceStatus.LATE).count();
            long excused = cRecs.stream().filter(r -> r.getStatus() == AttendanceStatus.EXCUSED).count();
            double pct = totalRecs == 0 ? 0.0 : Math.round(((present + late) * 1000.0) / totalRecs) / 10.0;

            MonthlyReportDto.ClassMonthlySummary cItem = new MonthlyReportDto.ClassMonthlySummary();
            cItem.setClassId(sc.getId());
            cItem.setClassName(sc.getClassName());
            cItem.setSection(sc.getSection());
            cItem.setTotalStudents(studentRepository.countBySchoolClassId(sc.getId()));
            cItem.setTotalRecords(totalRecs);
            cItem.setPresentCount(present);
            cItem.setAbsentCount(absent);
            cItem.setLateCount(late);
            cItem.setExcusedCount(excused);
            cItem.setAttendancePercentage(pct);
            classSummaries.add(cItem);
        }

        long allRecs = records.size();
        long allPresent = records.stream()
                .filter(r -> r.getStatus() == AttendanceStatus.PRESENT || r.getStatus() == AttendanceStatus.LATE)
                .count();
        double overallPct = allRecs == 0 ? 0.0 : Math.round((allPresent * 1000.0) / allRecs) / 10.0;

        report.setTotalClassesTracked(scopedClasses.size());
        report.setTotalStudents(students.size());
        report.setTotalSessions(sessionIds.size());
        report.setOverallAttendancePercentage(overallPct);
        report.setStudentSummaries(studentSummaries);
        report.setClassSummaries(classSummaries);
        return report;
    }

    private List<SchoolClass> resolveScopedClasses(User currentUser, Long classId) {
        if (classId != null) {
            SchoolClass sc = classRepository.findWithTeacherById(classId)
                    .orElseThrow(() -> new ResourceNotFoundException("Class not found with ID: " + classId));
            attendanceService.ensureClassAccess(sc, currentUser);
            return List.of(sc);
        }
        if (currentUser.getRole() == Role.ADMIN) {
            return classRepository.findAllByOrderByClassNameAscSectionAsc();
        }
        Teacher teacher = teacherRepository.findByUserId(currentUser.getId())
                .orElseThrow(() -> new ForbiddenActionException("Teacher profile not found"));
        return classRepository.findByTeacherIdOrderByClassNameAscSectionAsc(teacher.getId());
    }

    private void populateTodayStats(DashboardStatsDto stats, List<AttendanceRecord> todayRecords) {
        long present = todayRecords.stream()
                .filter(r -> r.getStatus() == AttendanceStatus.PRESENT || r.getStatus() == AttendanceStatus.LATE)
                .count();
        long absent = todayRecords.stream()
                .filter(r -> r.getStatus() == AttendanceStatus.ABSENT)
                .count();
        long total = todayRecords.size();
        stats.setTodayPresentCount(present);
        stats.setTodayAbsentCount(absent);
        stats.setTodayAttendancePercentage(total == 0 ? 0.0 : Math.round((present * 1000.0) / total) / 10.0);
    }
}
