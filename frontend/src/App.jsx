import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { NotificationProvider } from './context/NotificationContext';
import { SyncProvider } from './context/SyncContext';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';

import LoginPage from './pages/LoginPage';
import AdminDashboardPage from './pages/AdminDashboardPage';
import TeacherDashboardPage from './pages/TeacherDashboardPage';
import StudentsPage from './pages/StudentsPage';
import StudentFormPage from './pages/StudentFormPage';
import ClassesPage from './pages/ClassesPage';
import TeachersPage from './pages/TeachersPage';
import SessionsPage from './pages/SessionsPage';
import ManualAttendancePage from './pages/ManualAttendancePage';
import QrScannerPage from './pages/QrScannerPage';
import AttendanceVerificationPage from './pages/AttendanceVerificationPage';
import DailyReportPage from './pages/DailyReportPage';
import MonthlyReportPage from './pages/MonthlyReportPage';
import StudentHistoryPage from './pages/StudentHistoryPage';
import ProfileSettingsPage from './pages/ProfileSettingsPage';

function HomeRedirect() {
  const { isAuthenticated, isAdmin } = useAuth();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <Navigate to={isAdmin ? '/admin/dashboard' : '/teacher/dashboard'} replace />;
}

export default function App() {
  return (
    <NotificationProvider>
      <AuthProvider>
        <SyncProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/" element={<HomeRedirect />} />

              <Route
                element={
                  <ProtectedRoute>
                    <Layout />
                  </ProtectedRoute>
                }
              >
                <Route
                  path="/admin/dashboard"
                  element={
                    <ProtectedRoute allowedRoles={['ADMIN']}>
                      <AdminDashboardPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/teacher/dashboard"
                  element={
                    <ProtectedRoute allowedRoles={['TEACHER', 'ADMIN']}>
                      <TeacherDashboardPage />
                    </ProtectedRoute>
                  }
                />
                <Route path="/students" element={<StudentsPage />} />
                <Route
                  path="/students/new"
                  element={
                    <ProtectedRoute allowedRoles={['ADMIN']}>
                      <StudentFormPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/students/:id/edit"
                  element={
                    <ProtectedRoute allowedRoles={['ADMIN']}>
                      <StudentFormPage />
                    </ProtectedRoute>
                  }
                />
                <Route path="/students/:id/history" element={<StudentHistoryPage />} />
                <Route path="/classes" element={<ClassesPage />} />
                <Route
                  path="/teachers"
                  element={
                    <ProtectedRoute allowedRoles={['ADMIN']}>
                      <TeachersPage />
                    </ProtectedRoute>
                  }
                />
                <Route path="/sessions" element={<SessionsPage />} />
                <Route path="/sessions/:sessionId/manual" element={<ManualAttendancePage />} />
                <Route path="/sessions/:sessionId/qr" element={<QrScannerPage />} />
                <Route path="/sessions/:sessionId/verify" element={<AttendanceVerificationPage />} />
                <Route path="/reports/daily" element={<DailyReportPage />} />
                <Route path="/reports/monthly" element={<MonthlyReportPage />} />
                <Route path="/reports/student-history" element={<StudentHistoryPage />} />
                <Route path="/profile" element={<ProfileSettingsPage />} />
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </SyncProvider>
      </AuthProvider>
    </NotificationProvider>
  );
}
