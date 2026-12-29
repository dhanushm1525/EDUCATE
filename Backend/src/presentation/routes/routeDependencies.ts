import type { RequestHandler } from "express";

export type RouteController = {
  handle: RequestHandler;
};

export interface RouteDependencies {
  authenticateUser: RequestHandler;

  auth: {
    register: RouteController;
    login: RouteController;
    refreshToken: RouteController;
    logout: RouteController;
    resetPassword: RouteController;
    getCurrentUser: RouteController;
    googleSignIn: RouteController;
    verifyEmailOtp: RouteController;
    resendVerificationOtp: RouteController;
    forgotPassword: RouteController;
  };

  users: {
    getMyProfile: RouteController;
    getUsers: RouteController;
    updateUserStatus: RouteController;
    generateProfileImageUploadUrl: RouteController;
    updateProfileImage: RouteController;
  };

  courses: {
    create: RouteController;
    update: RouteController;
    submit: RouteController;
    getMine: RouteController;
    getTeacherById: RouteController;
    getPublished: RouteController;
    getPublishedById: RouteController;
    getPending: RouteController;
    approve: RouteController;
    reject: RouteController;
    generateThumbnailUploadUrl: RouteController;
    unpublish: RouteController;
    getLearningContent: RouteController;
    getStudentById: RouteController;
    getStudentLearningContent: RouteController;
  };

  categories: {
    create: RouteController;
    getAll: RouteController;
  };

  chapters: {
    create: RouteController;
    getByCourse: RouteController;
    getById: RouteController;
    update: RouteController;
    delete: RouteController;
  };

  lessons: {
    create: RouteController;
    getByChapter: RouteController;
    getById: RouteController;
    update: RouteController;
    delete: RouteController;
    generateMediaUploadUrl: RouteController;
    cleanupMedia: RouteController;
    getStudentLesson: RouteController;
  };

  teacherApplications: {
    create: RouteController;
    getPending: RouteController;
    approve: RouteController;
    reject: RouteController;
    generateUploadUrl: RouteController;
    getMine: RouteController;
  };

  assignments: {
    create: RouteController;
    getByLesson: RouteController;
    update: RouteController;
    delete: RouteController;
    getStudent: RouteController;
    submit: RouteController;
    getResults: RouteController;
    getTeacherSubmissions: RouteController;
    getTeacherSubmissionDetail: RouteController;
    gradeSubmission: RouteController;
    getTeacherAssignments: RouteController;
    startAttempt: RouteController;
    saveAnswers: RouteController;
  };

  enrollments: {
    enroll: RouteController;
    getMine: RouteController;
  };

  payments: {
    createOrder: RouteController;
    verify: RouteController;
    webhook: RouteController;
    purchaseWithWallet: RouteController;
  };

  courseProgress: {
    recordAccess: RouteController;
    completeLesson: RouteController;
    getMine: RouteController;
    saveVideoProgress: RouteController;
  };

  writtenAssignments: {
    create: RouteController;
    getByLesson: RouteController;
    getStudentCourseAssignments: RouteController;
    generateUploadUrl: RouteController;
    confirmSubmission: RouteController;
    reviewSubmission: RouteController;
    getTeacherSubmissions: RouteController;
    generateTeacherDownloadUrl: RouteController;
    getTeacherAssignments: RouteController;
  };

  reviews: {
    create: RouteController;
    update: RouteController;
    delete: RouteController;
    getByCourse: RouteController;
    getMine: RouteController;
    getAll: RouteController;
    adminDelete: RouteController;
  };

  wishlist: {
    add: RouteController;
    remove: RouteController;
    getMine: RouteController;
    getStatus: RouteController;
  };

  coupons: {
    create: RouteController;
    getAll: RouteController;
    getById: RouteController;
    update: RouteController;
    updateStatus: RouteController;
    getRedemptions: RouteController;
    validate: RouteController;
    getAvailable: RouteController;
  };

  studentWallet: {
    getWallet: RouteController;

    getTransactions: RouteController;

    createRechargeOrder: RouteController;

    verifyRecharge: RouteController;
  };

  teacherFinance: {
    getSummary: RouteController;

    getEarnings: RouteController;

    getWallet: RouteController;

    getWalletTransactions: RouteController;

    getPayouts: RouteController;

    createPayout: RouteController;
  };

  adminFinance: {
    getSummary: RouteController;

    getEarnings: RouteController;

    getPayouts: RouteController;

    approvePayout: RouteController;

    rejectPayout: RouteController;

    settlePayout: RouteController;
  };

  teacherLiveSessions: {
    create: RouteController;

    update: RouteController;

    publish: RouteController;

    getMine: RouteController;

    getById: RouteController;

    cancel: RouteController;

    start: RouteController;

    end: RouteController;

    getAttendance: RouteController;

    requestEarningsRelease: RouteController;
  };

  adminLiveSessionSettlements: {
    getReviews: RouteController;

    getReviewDetails: RouteController;

    approveSettlement: RouteController;

    rejectSettlement: RouteController;
  };

  publicLiveSessions: {
    getPublished: RouteController;

    getPublishedById: RouteController;
  };

  liveSessionBookings: {
    reserve: RouteController;

    getMine: RouteController;

    getById: RouteController;

    cancelReservation: RouteController;

    createCheckoutOrder: RouteController;

    verifyPayment: RouteController;

    cancelBooking: RouteController;

    getClassroomAccess: RouteController;
  };

  refunds: {
    getMine: RouteController;

    refreshLiveSessionRefund: RouteController;
  };

  // ============================================
  // CERTIFICATES
  // ============================================

  certificates: {
    getMine: RouteController;

    verify: RouteController;

    download: RouteController;

    revoke: RouteController;

    getAll: RouteController;
  };

  // ============================================
  // SUBSCRIPTION CONTROLLERS
  // ============================================

  subscriptions: {
    getPlans: RouteController;

    getAllPlans: RouteController;

    savePlan: RouteController;

    getMine: RouteController;

    createOrder: RouteController;

    verifyPayment: RouteController;

    purchaseWithWallet: RouteController;

    getAllSubscriptions: RouteController;

    getPayments: RouteController;

    refreshPayment: RouteController;

    cancelPayment: RouteController;
  };
}
