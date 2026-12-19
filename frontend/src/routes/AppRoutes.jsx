import { Navigate, Route, Routes } from "react-router-dom";
import LandingPage from "../pages/public/LandingPage";
import LoginPage from "../pages/public/LoginPage";
import RegisterPage from "../pages/public/RegisterPage";
import UnauthorizedPage from "../pages/public/UnauthorizedPage";
import DesignSystemPage from "../pages/shared/DesignSystemPage";
import PatientDashboard from "../pages/patient/PatientDashboard";
import MyTokensPage from "../pages/patient/MyTokensPage";
import DepartmentsPage from "../pages/patient/DepartmentsPage";
import BookAppointmentPage from "../pages/patient/BookAppointmentPage";
import AppointmentsHistoryPage from "../pages/patient/AppointmentsHistoryPage";
import PatientProfilePage from "../pages/patient/PatientProfilePage";
import ReceptionDashboard from "../pages/receptionist/ReceptionDashboard";
import WalkInDeskPage from "../pages/receptionist/WalkInDeskPage";
import ReceptionAppointmentsPage from "../pages/receptionist/ReceptionAppointmentsPage";
import DoctorDashboard from "../pages/doctor/DoctorDashboard";
import DoctorAppointmentsPage from "../pages/doctor/DoctorAppointmentsPage";
import NotificationsPage from "../pages/shared/NotificationsPage";
import EmergencyHelpPage from "../pages/shared/EmergencyHelpPage";
import CrowdIntelligencePage from "../pages/admin/CrowdIntelligencePage";
import AdminDashboard from "../pages/admin/AdminDashboard";
import AdminDepartmentsPage from "../pages/admin/AdminDepartmentsPage";
import AdminUsersPage from "../pages/admin/AdminUsersPage";
import AdminAuditLogsPage from "../pages/admin/AdminAuditLogsPage";
import ProtectedRoute from "./ProtectedRoute";
import { ROLES } from "../utils/constants";

export default function AppRoutes() {
  return (
    <Routes>
      {/* Public routes */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/unauthorized" element={<UnauthorizedPage />} />
      <Route path="/design-system" element={<DesignSystemPage />} />
      <Route path="/emergency" element={<EmergencyHelpPage />} />

      {/* Shared authenticated pages */}
      <Route
        path="/notifications"
        element={
          <ProtectedRoute>
            <NotificationsPage />
          </ProtectedRoute>
        }
      />

      {/* Patient Workspace (Phase 4) */}
      <Route
        path="/patient"
        element={
          <ProtectedRoute allowedRoles={[ROLES.PATIENT]}>
            <PatientDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/patient/tokens"
        element={
          <ProtectedRoute allowedRoles={[ROLES.PATIENT]}>
            <MyTokensPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/patient/departments"
        element={
          <ProtectedRoute allowedRoles={[ROLES.PATIENT]}>
            <DepartmentsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/patient/book"
        element={
          <ProtectedRoute allowedRoles={[ROLES.PATIENT]}>
            <BookAppointmentPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/patient/history"
        element={
          <ProtectedRoute allowedRoles={[ROLES.PATIENT]}>
            <AppointmentsHistoryPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/patient/profile"
        element={
          <ProtectedRoute allowedRoles={[ROLES.PATIENT]}>
            <PatientProfilePage />
          </ProtectedRoute>
        }
      />

      {/* Receptionist Console (Phase 6) */}
      <Route
        path="/reception"
        element={
          <ProtectedRoute allowedRoles={[ROLES.RECEPTIONIST]}>
            <ReceptionDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/reception/walk-in"
        element={
          <ProtectedRoute allowedRoles={[ROLES.RECEPTIONIST]}>
            <WalkInDeskPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/reception/appointments"
        element={
          <ProtectedRoute allowedRoles={[ROLES.RECEPTIONIST]}>
            <ReceptionAppointmentsPage />
          </ProtectedRoute>
        }
      />

      {/* Doctor Workspace (Phase 6) */}
      <Route
        path="/doctor"
        element={
          <ProtectedRoute allowedRoles={[ROLES.DOCTOR]}>
            <DoctorDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/doctor/appointments"
        element={
          <ProtectedRoute allowedRoles={[ROLES.DOCTOR]}>
            <DoctorAppointmentsPage />
          </ProtectedRoute>
        }
      />

      {/* Admin Control Center (Phases 9–10) */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute allowedRoles={[ROLES.ADMIN]}>
            <AdminDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/crowd"
        element={
          <ProtectedRoute allowedRoles={[ROLES.ADMIN]}>
            <CrowdIntelligencePage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/departments"
        element={
          <ProtectedRoute allowedRoles={[ROLES.ADMIN]}>
            <AdminDepartmentsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/users"
        element={
          <ProtectedRoute allowedRoles={[ROLES.ADMIN]}>
            <AdminUsersPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/audit-logs"
        element={
          <ProtectedRoute allowedRoles={[ROLES.ADMIN]}>
            <AdminAuditLogsPage />
          </ProtectedRoute>
        }
      />
      <Route path="/admin/*" element={<Navigate to="/admin" replace />} />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
