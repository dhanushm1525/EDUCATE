import { createApiRouter } from "../../presentation/routes";

import { authenticateUser } from "./authDependencies";

import {
  forgotPasswordController,
  getCurrentUserController,
  googleSignInController,
  loginController,
  logoutController,
  refreshTokenController,
  registerController,
  resendVerificationOtpController,
  resetPasswordController,
  verifyEmailOtpController,
} from "./authDependencies";

import {
  getMyProfileController,
  getUsersController,
  updateProfileImageController,
  updateUserStatusController,
} from "./userDependencies";

import { generateProfileImageUploadUrlController } from "./storageControllerDependencies";

import {
  approveCourseController,
  createCourseController,
  generateCourseThumbnailUploadUrlController,
  getCourseLearningContentController,
  getMyCoursesController,
  getPendingCoursesController,
  getPublishedCourseByIdController,
  getPublishedCoursesController,
  getTeacherCourseByIdController,
  rejectCourseController,
  submitCourseController,
  unpublishCourseController,
  updateCourseController,
  getStudentCourseController,
  getStudentCourseLearningContentController,
} from "./courseDependencies";

import {
  createCategoryController,
  getCategoriesController,
} from "./categoryDependencies";

import {
  createChapterController,
  deleteChapterController,
  getChapterByIdController,
  getChaptersByCourseController,
  updateChapterController,
} from "./chapterDependencies";

import {
  cleanupLessonMediaController,
  createLessonController,
  deleteLessonController,
  generateLessonMediaUploadUrlController,
  getLessonByIdController,
  getLessonsByChapterController,
  getStudentLessonController,
  updateLessonController,
} from "./lessonDependencies";

import {
  approveTeacherApplicationController,
  createTeacherApplicationController,
  generateTeacherApplicationUploadUrlController,
  getMyTeacherApplicationController,
  getPendingTeacherApplicationsController,
  rejectTeacherApplicationController,
} from "./teacherApplicationDependencies";

import {
  createAssignmentController,
  deleteAssignmentController,
  getAssignmentByLessonController,
  getAssignmentResultsController,
  getStudentAssignmentController,
  getTeacherAssignmentSubmissionsController,
  getTeacherAssignmentsController,
  getTeacherSubmissionDetailController,
  gradeAssignmentSubmissionController,
  saveAssignmentAnswersController,
  startAssignmentAttemptController,
  submitAssignmentController,
  updateAssignmentController,
} from "./assignmentDependencies";

import {
  enrollInCourseController,
  getMyEnrolledCoursesController,
} from "./enrollmentDependencies";

import { courseProgressControllers } from "./courseProgressDependencies";

import {
  createWrittenAssignmentController,
  generateWrittenAssignmentUploadUrlController,
  getStudentCourseWrittenAssignmentsController,
  getWrittenAssignmentsByLessonController,
  confirmWrittenAssignmentSubmissionController,
  reviewWrittenAssignmentSubmissionController,
  getTeacherWrittenAssignmentSubmissionsController,
  generateTeacherWrittenAssignmentDownloadUrlController,
  getTeacherWrittenAssignmentsController,
} from "./writtenAssignmentDependencies";

import {
  createPaymentOrderController,
  verifyPaymentController,
  handlePaymentWebhookController,
} from "./paymentDependencies";

import { reviewControllers } from "./reviewDependencies";

import { wishlistControllers } from "./wishlistDependencies";

import {
  createCouponController,
  getCouponsController,
  getCouponDetailsController,
  updateCouponController,
  updateCouponStatusController,
  getCouponRedemptionsController,
  validateCouponController,
  getAvailableCouponsController,
} from "./couponDependencies";

import {
  teacherFinanceControllers,
  adminFinanceControllers,
} from "./financeDependencies";

import { teacherLiveSessionControllers } from "./liveSessionDependencies";

import {
  getPublishedLiveSessionsController,
  getPublishedLiveSessionByIdController,
} from "./liveSessionDependencies";

import { liveSessionBookingControllers } from "./liveSessionDependencies";

import {
  getAdminLiveSessionSettlementReviewsController,

  getAdminLiveSessionSettlementReviewDetailsController,

  approveAdminLiveSessionSettlementController,

  rejectAdminLiveSessionSettlementController,
} from "./adminLiveSessionSettlementDependencies";

import { refundControllers } from "./refundDependencies";

// ============================================
// API ROUTE DEPENDENCY CONFIGURATION
// ============================================

export const apiRoutes = createApiRouter({
  authenticateUser,

  auth: {
    register: registerController,
    login: loginController,
    refreshToken: refreshTokenController,
    logout: logoutController,
    resetPassword: resetPasswordController,
    getCurrentUser: getCurrentUserController,
    googleSignIn: googleSignInController,
    verifyEmailOtp: verifyEmailOtpController,
    resendVerificationOtp: resendVerificationOtpController,
    forgotPassword: forgotPasswordController,
  },

  users: {
    getMyProfile: getMyProfileController,
    getUsers: getUsersController,
    updateUserStatus: updateUserStatusController,
    generateProfileImageUploadUrl:
      generateProfileImageUploadUrlController,
    updateProfileImage: updateProfileImageController,
  },

  courses: {
    create: createCourseController,
    update: updateCourseController,
    submit: submitCourseController,
    unpublish: unpublishCourseController,
    getMine: getMyCoursesController,
    getTeacherById: getTeacherCourseByIdController,
    getPublished: getPublishedCoursesController,
    getPublishedById: getPublishedCourseByIdController,
    getPending: getPendingCoursesController,
    approve: approveCourseController,
    reject: rejectCourseController,
    getLearningContent: getCourseLearningContentController,
    generateThumbnailUploadUrl:
      generateCourseThumbnailUploadUrlController,
    getStudentById: getStudentCourseController,
    getStudentLearningContent:
      getStudentCourseLearningContentController,
  },

  categories: {
    create: createCategoryController,
    getAll: getCategoriesController,
  },

  chapters: {
    create: createChapterController,
    getByCourse: getChaptersByCourseController,
    getById: getChapterByIdController,
    update: updateChapterController,
    delete: deleteChapterController,
  },

  lessons: {
    create: createLessonController,
    getByChapter: getLessonsByChapterController,
    getById: getLessonByIdController,
    update: updateLessonController,
    delete: deleteLessonController,
    generateMediaUploadUrl:
      generateLessonMediaUploadUrlController,
    cleanupMedia: cleanupLessonMediaController,
    getStudentLesson: getStudentLessonController,
  },

  teacherApplications: {
    create: createTeacherApplicationController,
    getPending: getPendingTeacherApplicationsController,
    approve: approveTeacherApplicationController,
    reject: rejectTeacherApplicationController,
    generateUploadUrl:
      generateTeacherApplicationUploadUrlController,
    getMine: getMyTeacherApplicationController,
  },

  assignments: {
    create: createAssignmentController,
    getByLesson: getAssignmentByLessonController,
    update: updateAssignmentController,
    delete: deleteAssignmentController,
    getStudent: getStudentAssignmentController,
    submit: submitAssignmentController,
    getResults: getAssignmentResultsController,
    getTeacherSubmissions:
      getTeacherAssignmentSubmissionsController,
    getTeacherSubmissionDetail:
      getTeacherSubmissionDetailController,
    gradeSubmission: gradeAssignmentSubmissionController,
    getTeacherAssignments: getTeacherAssignmentsController,
    startAttempt: startAssignmentAttemptController,
    saveAnswers: saveAssignmentAnswersController,
  },

  writtenAssignments: {
    create: createWrittenAssignmentController,
    getByLesson: getWrittenAssignmentsByLessonController,
    getTeacherAssignments:
      getTeacherWrittenAssignmentsController,
    getStudentCourseAssignments:
      getStudentCourseWrittenAssignmentsController,
    generateUploadUrl:
      generateWrittenAssignmentUploadUrlController,
    confirmSubmission:
      confirmWrittenAssignmentSubmissionController,
    reviewSubmission:
      reviewWrittenAssignmentSubmissionController,
    getTeacherSubmissions:
      getTeacherWrittenAssignmentSubmissionsController,
    generateTeacherDownloadUrl:
      generateTeacherWrittenAssignmentDownloadUrlController,
  },

  enrollments: {
    enroll: enrollInCourseController,
    getMine: getMyEnrolledCoursesController,
  },

  payments: {
    createOrder: createPaymentOrderController,
    verify: verifyPaymentController,
    webhook: handlePaymentWebhookController,
  },

  courseProgress: courseProgressControllers,

  reviews: reviewControllers,

  wishlist: wishlistControllers,

  coupons: {
    create: createCouponController,
    getAll: getCouponsController,
    getById: getCouponDetailsController,
    update: updateCouponController,
    updateStatus: updateCouponStatusController,
    getRedemptions: getCouponRedemptionsController,
    validate: validateCouponController,
    getAvailable: getAvailableCouponsController,
  },

  teacherFinance: teacherFinanceControllers,

  adminFinance: adminFinanceControllers,

  teacherLiveSessions: teacherLiveSessionControllers,

  // ============================================
  // ADMIN LIVE SESSION SETTLEMENT
  // ============================================

  adminLiveSessionSettlements: {
    getReviews:
      getAdminLiveSessionSettlementReviewsController,

    getReviewDetails:
      getAdminLiveSessionSettlementReviewDetailsController,

    approveSettlement:
      approveAdminLiveSessionSettlementController,

    rejectSettlement:
      rejectAdminLiveSessionSettlementController,
  },

  // ============================================
  // PUBLIC LIVE SESSIONS
  // ============================================

  publicLiveSessions: {
    getPublished: getPublishedLiveSessionsController,

    getPublishedById:
      getPublishedLiveSessionByIdController,
  },

  liveSessionBookings: liveSessionBookingControllers,

  refunds: refundControllers,
});