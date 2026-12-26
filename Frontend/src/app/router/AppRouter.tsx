import { Routes, Route } from "react-router-dom";

// ============================================
// PUBLIC PAGES
// ============================================

import LandingPage from "../../pages/auth/LandingPage";
import LoginPage from "../../pages/auth/LoginPage";
import RegisterPage from "../../pages/auth/RegisterPage";
import VerifyEmailPage from "../../pages/auth/VerifyEmailPage";
import ForgotPasswordPage from "../../pages/auth/ForgotPasswordPage";
import ResetPasswordPage from "../../pages/auth/ResetPasswordPage";

import CourseDetailsPage from "../../pages/course/CourseDetailsPage";
import CoursesPage from "../../pages/course/CoursesPage";

// ============================================
// STUDENT PAGES
// ============================================

import StudentDashboardPage from "../../pages/student/StudentDashboardPage";
import StudentProfilePage from "../../pages/student/StudentProfilePage";
import MyLearningPage from "../../pages/student/MyLearningPage";
import StudentCoursesPage from "../../pages/student/StudentCoursesPage";
import StudentLearningPage from "../../pages/student/StudentLearningPage";
import BecomeTeacherPage from "../../pages/student/BecomeTeacherPage";
import StudentWishlistPage from "../../pages/student/StudentWishlistPage";
import StudentWalletPage from "../../pages/student/StudentWalletPage";

// ============================================
// TEACHER PAGES
// ============================================

import TeacherDashboard from "../../pages/teacher/TeacherDashboard";
import TeacherProfilePage from "../../pages/teacher/TeacherProfilePafe";

import CreateCoursePage from "../../pages/teacher/CreateCoursePage";
import MyCoursesPage from "../../pages/teacher/MyCoursesPage";
import CourseBuilderPage from "../../pages/teacher/CourseBuilderPage";

import LessonManagementPage from "../../pages/teacher/LessonManagementPage";

import AssignmentManagementPage from "../../pages/teacher/AssignmentManagementPage";
import TeacherAssignmentSubmissionsPage from "../../pages/teacher/TeacherAssignmentSubmissionsPage";
import TeacherSubmissionDetailPage from "../../pages/teacher/TeacherSubmissionDetailPage";
import TeacherAssignmentOverviewPage from "../../pages/teacher/TeacherAssignmentOverviewPage";

import TeacherCoursesPage from "../../pages/teacher/TeacherCoursesPage";
import TeacherMyLearningPage from "../../pages/teacher/TeacherMyLearningPage";
import TeacherLearningPage from "../../pages/teacher/TeacherLearningPage";

import WrittenAssignmentManagementPage from "../../pages/teacher/WrittenAssignmentManagementPage";
import TeacherWrittenAssignmentSubmissionDetailPage from "../../pages/teacher/TeacherWrittenAssignmentSubmissionDetailPage";
import TeacherWrittenAssignmentSubmissionsPage from "../../pages/teacher/TeacherWrittenAssignmentSubmissionsPage";
import TeacherWrittenAssignmentsPage from "../../pages/teacher/TeacherWrittenAssignmentsPage";

import TeacherWishlistPage from "../../pages/teacher/TeacherWishlistPage";

import TeacherFinancePage from "../../pages/teacher/TeacherFinancePage";

// ============================================
// TEACHER LIVE SESSION PAGES
// ============================================

import TeacherLiveSessionsPage from "../../pages/teacher/TeacherLiveSessionsPage";
import CreateLiveSessionPage from "../../pages/teacher/CreateLiveSessionPage";
import EditLiveSessionPage from "../../pages/teacher/EditLiveSessionPage";
import TeacherLiveSessionDetailsPage from "../../pages/teacher/TeacherLiveSessionDetailsPage";
import TeacherLiveSessionAttendancePage from "../../pages/teacher/TeacherLiveSessionAttendancePage";

// ============================================
// SHARED LEARNER LIVE SESSION PAGES
// ============================================

import ExploreLiveSessionsPage from "../../pages/liveSessions/ExploreLiveSessionsPage";
import PublicLiveSessionDetailsPage from "../../pages/liveSessions/PublicLiveSessionDetailsPage";
import MyLiveSessionsPage from "../../pages/liveSessions/MyLiveSessionsPage";
import MyLiveSessionBookingDetailsPage from "../../pages/liveSessions/MyLiveSessionBookingDetailsPage";
import LiveSessionClassroomPage from "../../pages/liveSessions/LiveSessionClassroomPage";

// ============================================
// ADMIN PAGES
// ============================================

import AdminDashboard from "../../pages/admin/AdminDashboard";
import AdminProfilePage from "../../components/admin/AdminProfilePage";
import CourseApprovalPage from "../../pages/admin/CourseApprovalPage";
import CategoriesPage from "../../pages/admin/CategoriesPage";
import AdminStudentsPage from "../../pages/admin/AdminStudentsPage";
import AdminTeachersPage from "../../pages/admin/AdminTeachersPage";
import TeacherApplicationsPage from "../../pages/admin/TeacherApplicationsPage";
import AdminCoursesPage from "../../pages/admin/AdminCoursesPage";
import AdminReviewsPage from "../../pages/admin/AdminReviewsPage";
import AdminCouponsPage from "../../pages/admin/AdminCouponsPage";
import AdminFinancePage from "../../pages/admin/AdminFinancePage";
import AdminLiveSessionSettlementReviewsPage from "../../pages/admin/AdminLiveSessionSettlementReviewsPage";
import AdminLiveSessionSettlementReviewDetailsPage from "../../pages/admin/AdminLiveSessionSettlementReviewDetailsPage";

// ============================================
// LAYOUTS
// ============================================

import AdminLayout from "../../components/admin/AdminLayout";
import TeacherLayout from "../../components/teacher/layout/TeacherLayout";

// ============================================
// ROUTE GUARDS
// ============================================

import RoleRoute from "./RoleRoute";
import PublicRoute from "./PublicRoute";

// ============================================
// SHARED LEARNER REFUND PAGES
// ============================================

import MyRefundsPage from "../../pages/refunds/MyRefundsPage";

// ============================================
// APPLICATION ROUTER
// ============================================

export function AppRouter() {
  return (
    <Routes>
      {/* ============================================
          PUBLIC AUTH ROUTES
      ============================================ */}

      <Route element={<PublicRoute />}>
        <Route path="/" element={<LandingPage />} />

        <Route path="/login" element={<LoginPage />} />

        <Route path="/register" element={<RegisterPage />} />

        <Route path="/verify-email" element={<VerifyEmailPage />} />

        <Route path="/forgot-password" element={<ForgotPasswordPage />} />

        <Route path="/reset-password" element={<ResetPasswordPage />} />
      </Route>

      {/* ============================================
          PUBLIC COURSE DISCOVERY
      ============================================ */}

      <Route path="/courses" element={<CoursesPage />} />

      <Route path="/courses/:courseId" element={<CourseDetailsPage />} />

      {/* ============================================
          STUDENT ROUTES
      ============================================ */}

      <Route element={<RoleRoute allowedRoles={["student"]} />}>
        <Route path="/student" element={<StudentDashboardPage />} />

        <Route path="/student/profile" element={<StudentProfilePage />} />

        <Route path="/student/courses" element={<StudentCoursesPage />} />

        <Route path="/student/my-courses" element={<MyLearningPage />} />

        <Route path="/student/courses/:courseId/learn" element={<StudentLearningPage />} />

        <Route path="/student/become-teacher" element={<BecomeTeacherPage />} />

        <Route path="/student/wishlist" element={<StudentWishlistPage />} />

        {/* ============================================
            STUDENT WALLET
        ============================================ */}

        <Route path="/student/wallet" element={<StudentWalletPage role="student" />} />

        {/* ============================================
            STUDENT LIVE CLASSROOM
        ============================================ */}

        <Route
          path="/student/my-live-sessions/classroom/:liveSessionId"
          element={<LiveSessionClassroomPage role="student" entryRole="participant" />}
        />

        {/* ============================================
            STUDENT REFUNDS
        ============================================ */}

        <Route path="/student/refunds" element={<MyRefundsPage role="student" />} />

        {/* ============================================
            STUDENT LIVE SESSION DISCOVERY
        ============================================ */}

        <Route path="/student/live-sessions" element={<ExploreLiveSessionsPage role="student" />} />

        <Route
          path="/student/live-sessions/:liveSessionId"
          element={<PublicLiveSessionDetailsPage role="student" />}
        />

        {/* ============================================
            STUDENT LIVE SESSION BOOKINGS
        ============================================ */}

        <Route path="/student/my-live-sessions" element={<MyLiveSessionsPage role="student" />} />

        <Route
          path="/student/my-live-sessions/:bookingId"
          element={<MyLiveSessionBookingDetailsPage role="student" />}
        />
      </Route>

      {/* ============================================
          TEACHER ROUTES
      ============================================ */}

      <Route element={<RoleRoute allowedRoles={["teacher"]} />}>
        <Route path="/teacher" element={<TeacherDashboard />} />

        {/* ============================================
            TEACHER HOST CLASSROOM
        ============================================ */}

        <Route
          path="/teacher/live-sessions/:liveSessionId/classroom"
          element={<LiveSessionClassroomPage role="teacher" entryRole="host" />}
        />

        {/* ============================================
            TEACHER PARTICIPANT CLASSROOM
        ============================================ */}

        <Route
          path="/teacher/my-live-sessions/classroom/:liveSessionId"
          element={<LiveSessionClassroomPage role="teacher" entryRole="participant" />}
        />

        {/* ============================================
            TEACHER REFUNDS
        ============================================ */}

        <Route path="/teacher/refunds" element={<MyRefundsPage role="teacher" />} />

        <Route path="/teacher/profile" element={<TeacherProfilePage />} />

        {/* ============================================
            TEACHER COURSE MANAGEMENT
        ============================================ */}

        <Route path="/teacher/courses" element={<MyCoursesPage />} />

        <Route path="/teacher/courses/create" element={<CreateCoursePage />} />

        <Route path="/teacher/courses/:courseId" element={<CourseBuilderPage />} />

        <Route
          path="/teacher/courses/:courseId/chapters/:chapterId/lessons"
          element={<LessonManagementPage />}
        />

        {/* ============================================
            TEACHER LEARNING
        ============================================ */}

        <Route path="/teacher/explore-courses" element={<TeacherCoursesPage />} />

        <Route path="/teacher/my-learning" element={<TeacherMyLearningPage />} />

        <Route path="/teacher/learn/:courseId" element={<TeacherLearningPage />} />

        {/* ============================================
            TEACHER MCQ ASSIGNMENTS
        ============================================ */}

        <Route
          path="/teacher/courses/:courseId/chapters/:chapterId/lessons/:lessonId/assignment"
          element={<AssignmentManagementPage />}
        />

        <Route path="/teacher/assignments" element={<TeacherAssignmentOverviewPage />} />

        <Route
          path="/teacher/assignments/:assignmentId/submissions"
          element={<TeacherAssignmentSubmissionsPage />}
        />

        <Route
          path="/teacher/assignments/:assignmentId/submissions/:submissionId"
          element={<TeacherSubmissionDetailPage />}
        />

        {/* ============================================
            TEACHER WRITTEN ASSIGNMENTS
        ============================================ */}

        <Route
          path="/teacher/courses/:courseId/chapters/:chapterId/lessons/:lessonId/written-assignments"
          element={<WrittenAssignmentManagementPage />}
        />

        <Route path="/teacher/written-assignments" element={<TeacherWrittenAssignmentsPage />} />

        <Route
          path="/teacher/written-assignments/:writtenAssignmentId/submissions"
          element={<TeacherWrittenAssignmentSubmissionsPage />}
        />

        <Route
          path="/teacher/written-assignments/:writtenAssignmentId/submissions/:submissionId"
          element={<TeacherWrittenAssignmentSubmissionDetailPage />}
        />

        {/* ============================================
            TEACHER WISHLIST
        ============================================ */}

        <Route path="/teacher/wishlist" element={<TeacherWishlistPage />} />

        {/* ============================================
            TEACHER LIVE SESSION MANAGEMENT
        ============================================ */}

        <Route path="/teacher/live-sessions" element={<TeacherLiveSessionsPage />} />

        <Route path="/teacher/live-sessions/create" element={<CreateLiveSessionPage />} />

        <Route
          path="/teacher/live-sessions/:liveSessionId"
          element={<TeacherLiveSessionDetailsPage />}
        />

        <Route
          path="/teacher/live-sessions/:liveSessionId/edit"
          element={<EditLiveSessionPage />}
        />

        <Route
          path="/teacher/live-sessions/:liveSessionId/attendance"
          element={<TeacherLiveSessionAttendancePage />}
        />

        {/* ============================================
            TEACHER LIVE SESSION DISCOVERY
        ============================================ */}

        <Route
          path="/teacher/explore-live-sessions"
          element={<ExploreLiveSessionsPage role="teacher" />}
        />

        <Route
          path="/teacher/explore-live-sessions/:liveSessionId"
          element={<PublicLiveSessionDetailsPage role="teacher" />}
        />

        {/* ============================================
            TEACHER LIVE SESSION BOOKINGS
        ============================================ */}

        <Route path="/teacher/my-live-sessions" element={<MyLiveSessionsPage role="teacher" />} />

        <Route
          path="/teacher/my-live-sessions/:bookingId"
          element={<MyLiveSessionBookingDetailsPage role="teacher" />}
        />

        {/* ============================================
            TEACHER FINANCE AND UNIFIED WALLET
        ============================================ */}

        <Route
          path="/teacher/finance"
          element={
            <TeacherLayout
              mainClassName="
                min-h-screen min-w-0
                bg-gray-50 text-gray-900
              "
            >
              <TeacherFinancePage />
            </TeacherLayout>
          }
        />
      </Route>

      {/* ============================================
          ADMIN ROUTES
      ============================================ */}

      <Route element={<RoleRoute allowedRoles={["admin"]} />}>
        <Route element={<AdminLayout />}>
          <Route path="/admin" element={<AdminDashboard />} />

          <Route path="/admin/profile" element={<AdminProfilePage />} />

          <Route path="/admin/courses/pending" element={<CourseApprovalPage />} />

          <Route path="/admin/categories" element={<CategoriesPage />} />

          <Route path="/admin/students" element={<AdminStudentsPage />} />

          <Route path="/admin/teachers" element={<AdminTeachersPage />} />

          <Route path="/admin/teacher-applications" element={<TeacherApplicationsPage />} />

          <Route path="/admin/courses" element={<AdminCoursesPage />} />

          <Route path="/admin/reviews" element={<AdminReviewsPage />} />

          <Route path="/admin/coupons" element={<AdminCouponsPage />} />

          {/* ============================================
              ADMIN LIVE SESSION SETTLEMENT REVIEWS
          ============================================ */}

          <Route
            path="/admin/live-sessions/settlement-reviews"
            element={<AdminLiveSessionSettlementReviewsPage />}
          />

          <Route
            path="/admin/live-sessions/settlement-reviews/:liveSessionId"
            element={<AdminLiveSessionSettlementReviewDetailsPage />}
          />

          {/* ============================================
              ADMIN FINANCE
          ============================================ */}

          <Route
            path="/admin/finance"
            element={
              <div
                className="
                  min-h-[70vh] min-w-0
                  rounded-xl bg-gray-50 text-gray-900
                "
              >
                <AdminFinancePage />
              </div>
            }
          />
        </Route>
      </Route>
    </Routes>
  );
}
