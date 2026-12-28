import { createApiRouter } from "../../presentation/routes";

import {
  authenticateUser,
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
  getStudentCourseController,
  getStudentCourseLearningContentController,
  getTeacherCourseByIdController,
  rejectCourseController,
  submitCourseController,
  unpublishCourseController,
  updateCourseController,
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
  confirmWrittenAssignmentSubmissionController,
  createWrittenAssignmentController,
  generateTeacherWrittenAssignmentDownloadUrlController,
  generateWrittenAssignmentUploadUrlController,
  getStudentCourseWrittenAssignmentsController,
  getTeacherWrittenAssignmentSubmissionsController,
  getTeacherWrittenAssignmentsController,
  getWrittenAssignmentsByLessonController,
  reviewWrittenAssignmentSubmissionController,
} from "./writtenAssignmentDependencies";

import {
  createPaymentOrderController,
  handlePaymentWebhookController,
  verifyPaymentController,
} from "./paymentDependencies";

import { purchaseCourseWithWalletController } from "./walletCoursePaymentDependencies";

import { reviewControllers } from "./reviewDependencies";

import { wishlistControllers } from "./wishlistDependencies";

import {
  createCouponController,
  getAvailableCouponsController,
  getCouponDetailsController,
  getCouponRedemptionsController,
  getCouponsController,
  updateCouponController,
  updateCouponStatusController,
  validateCouponController,
} from "./couponDependencies";

import {
  adminFinanceControllers,
  teacherFinanceControllers,
} from "./financeDependencies";

import { studentWalletControllers } from "./studentWalletDependencies";

import {
  getPublishedLiveSessionByIdController,
  getPublishedLiveSessionsController,
  liveSessionBookingControllers,
  teacherLiveSessionControllers,
} from "./liveSessionDependencies";

import {
  approveAdminLiveSessionSettlementController,
  getAdminLiveSessionSettlementReviewDetailsController,
  getAdminLiveSessionSettlementReviewsController,
  rejectAdminLiveSessionSettlementController,
} from "./adminLiveSessionSettlementDependencies";

import { refundControllers } from "./refundDependencies";

import { certificateControllers } from "./certificateDependencies";

// ============================================
// API ROUTE DEPENDENCY CONFIGURATION
// ============================================

export const apiRoutes = createApiRouter({
  authenticateUser,

  // ============================================
  // AUTHENTICATION
  // ============================================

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

  // ============================================
  // USERS
  // ============================================

  users: {
    getMyProfile: getMyProfileController,

    getUsers: getUsersController,

    updateUserStatus: updateUserStatusController,

    generateProfileImageUploadUrl:
      generateProfileImageUploadUrlController,

    updateProfileImage: updateProfileImageController,
  },

  // ============================================
  // COURSES
  // ============================================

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

  // ============================================
  // CATEGORIES
  // ============================================

  categories: {
    create: createCategoryController,

    getAll: getCategoriesController,
  },

  // ============================================
  // CHAPTERS
  // ============================================

  chapters: {
    create: createChapterController,

    getByCourse: getChaptersByCourseController,

    getById: getChapterByIdController,

    update: updateChapterController,

    delete: deleteChapterController,
  },

  // ============================================
  // LESSONS
  // ============================================

  lessons: {
    create: createLessonController,

    getByChapter: getLessonsByChapterController,

    getById: getLessonByIdController,

    update: updateLessonController,

    delete: deleteLessonController,

    generateMediaUploadUrl:
      generateLessonMediaUploadUrlController,

    cleanupMedia:
      cleanupLessonMediaController,

    getStudentLesson:
      getStudentLessonController,
  },

  // ============================================
  // TEACHER APPLICATIONS
  // ============================================

  teacherApplications: {
    create: createTeacherApplicationController,

    getPending:
      getPendingTeacherApplicationsController,

    approve:
      approveTeacherApplicationController,

    reject:
      rejectTeacherApplicationController,

    generateUploadUrl:
      generateTeacherApplicationUploadUrlController,

    getMine:
      getMyTeacherApplicationController,
  },

  // ============================================
  // MCQ ASSIGNMENTS
  // ============================================

  assignments: {
    create:
      createAssignmentController,

    getByLesson:
      getAssignmentByLessonController,

    update:
      updateAssignmentController,

    delete:
      deleteAssignmentController,

    getStudent:
      getStudentAssignmentController,

    submit:
      submitAssignmentController,

    getResults:
      getAssignmentResultsController,

    getTeacherSubmissions:
      getTeacherAssignmentSubmissionsController,

    getTeacherSubmissionDetail:
      getTeacherSubmissionDetailController,

    gradeSubmission:
      gradeAssignmentSubmissionController,

    getTeacherAssignments:
      getTeacherAssignmentsController,

    startAttempt:
      startAssignmentAttemptController,

    saveAnswers:
      saveAssignmentAnswersController,
  },

  // ============================================
  // WRITTEN ASSIGNMENTS
  // ============================================

  writtenAssignments: {
    create:
      createWrittenAssignmentController,

    getByLesson:
      getWrittenAssignmentsByLessonController,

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

  // ============================================
  // ENROLLMENTS
  // ============================================

  enrollments: {
    enroll:
      enrollInCourseController,

    getMine:
      getMyEnrolledCoursesController,
  },

  // ============================================
  // PAYMENTS
  // ============================================

  payments: {
    createOrder:
      createPaymentOrderController,

    verify:
      verifyPaymentController,

    webhook:
      handlePaymentWebhookController,

    purchaseWithWallet:
      purchaseCourseWithWalletController,
  },

  // ============================================
  // COURSE PROGRESS
  // ============================================

  courseProgress:
    courseProgressControllers,

  // ============================================
  // REVIEWS
  // ============================================

  reviews:
    reviewControllers,

  // ============================================
  // WISHLIST
  // ============================================

  wishlist:
    wishlistControllers,

  // ============================================
  // COUPONS
  // ============================================

  coupons: {
    create:
      createCouponController,

    getAll:
      getCouponsController,

    getById:
      getCouponDetailsController,

    update:
      updateCouponController,

    updateStatus:
      updateCouponStatusController,

    getRedemptions:
      getCouponRedemptionsController,

    validate:
      validateCouponController,

    getAvailable:
      getAvailableCouponsController,
  },

  // ============================================
  // STUDENT WALLET
  // ============================================

  studentWallet:
    studentWalletControllers,

  // ============================================
  // TEACHER FINANCE
  // ============================================

  teacherFinance:
    teacherFinanceControllers,

  // ============================================
  // ADMIN FINANCE
  // ============================================

  adminFinance:
    adminFinanceControllers,

  // ============================================
  // TEACHER LIVE SESSIONS
  // ============================================

  teacherLiveSessions:
    teacherLiveSessionControllers,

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
    getPublished:
      getPublishedLiveSessionsController,

    getPublishedById:
      getPublishedLiveSessionByIdController,
  },

  // ============================================
  // LIVE SESSION BOOKINGS
  // ============================================

  liveSessionBookings:
    liveSessionBookingControllers,

  // ============================================
  // REFUNDS
  // ============================================

  refunds: refundControllers,

  certificates: certificateControllers,
});