export const API_ROUTES = {
  auth: {
    register: "/auth/register",
    verifyEmail: "/auth/verify-email",
    resendVerificationOtp: "/auth/resend-verification-otp",
    login: "/auth/login",
    refresh: "/auth/refresh",
    currentUser: "/auth/me",
    logout: "/auth/logout",
    forgotPassword: "/auth/forgot-password",
    resetPassword: "/auth/reset-password",
    googleSignIn: "/auth/google",
  },

  users: {
    profile: "/users/profile",
  },

  storage: {
    profileImageUploadUrl: "/storage/profile-image/upload-url",
    profileImage: "/storage/profile-image",
  },

  categories: {
    base: "/categories",
  },

  courses: {
    base: "/courses",
    myCourses: "/courses/my-courses",
    pending: "/courses/pending",

    byId: (courseId: string) => `/courses/${courseId}`,
    manage: (courseId: string) => `/courses/${courseId}/manage`,
    submit: (courseId: string) => `/courses/${courseId}/submit`,
    approve: (courseId: string) => `/courses/${courseId}/approve`,
    reject: (courseId: string) => `/courses/${courseId}/reject`,
    unpublish: (courseId: string) => `/courses/${courseId}/unpublish`,
    learningContent: (courseId: string) => `/courses/${courseId}/learning-content`,
    thumbnailUploadUrl: (courseId: string) => `/courses/${courseId}/thumbnail/upload-url`,
    studentById: (courseId: string) => `/courses/${courseId}/student`,
    studentLearningContent: (courseId: string) => `/courses/${courseId}/student/learning-content`,
  },

  chapters: {
    byCourse: (courseId: string) => `/courses/${courseId}/chapters`,
    byId: (courseId: string, chapterId: string) => `/courses/${courseId}/chapters/${chapterId}`,
  },

  lessons: {
    byChapter: (courseId: string, chapterId: string) =>
      `/courses/${courseId}/chapters/${chapterId}/lessons`,

    byId: (courseId: string, chapterId: string, lessonId: string) =>
      `/courses/${courseId}/chapters/${chapterId}/lessons/${lessonId}`,

    mediaUploadUrl: (courseId: string, chapterId: string, lessonId: string) =>
      `/courses/${courseId}/chapters/${chapterId}/lessons/${lessonId}/media/upload-url`,

    media: (courseId: string, chapterId: string, lessonId: string) =>
      `/courses/${courseId}/chapters/${chapterId}/lessons/${lessonId}/media`,

    studentById: (courseId: string, chapterId: string, lessonId: string) =>
      `/courses/${courseId}/chapters/${chapterId}/lessons/${lessonId}/student`,
  },

  assignments: {
    byLesson: (lessonId: string) => `/lessons/${lessonId}/assignment`,
    byId: (assignmentId: string) => `/assignments/${assignmentId}`,

    // Teacher APIs
    teacher: {
      submissions: (assignmentId: string) => `/teacher/assignments/${assignmentId}/submissions`,

      submissionDetail: (assignmentId: string, submissionId: string) =>
        `/teacher/assignments/${assignmentId}/submissions/${submissionId}`,

      gradeSubmission: (assignmentId: string, submissionId: string) =>
        `/teacher/assignments/${assignmentId}/submissions/${submissionId}/grade`,

      myAssignments: "/teacher/assignments",
    },

    // Student APIs
    student: {
      byLesson: (lessonId: string) => `/assignments/student/lessons/${lessonId}/assignment`,

      start: (assignmentId: string) => `/assignments/student/assignments/${assignmentId}/start`,

      submit: (assignmentId: string) => `/assignments/student/assignments/${assignmentId}/submit`,

      results: (assignmentId: string) => `/assignments/student/assignments/${assignmentId}/results`,

      saveAnswers: (assignmentId: string, submissionId: string) =>
        `/assignments/student/assignments/${assignmentId}/attempts/${submissionId}/answers`,
    },
  },

  enrollments: {
    base: "/enrollments",
    enroll: (courseId: string) => `/enrollments/${courseId}`,
    myCourses: "/enrollments/my-courses",
  },

  payments: {
    createOrder: (courseId: string) => `/payments/courses/${courseId}/order`,

    verify: "/payments/verify",

    purchaseWithWallet: (courseId: string) => `/payments/courses/${courseId}/wallet`,
  },

  teacher: {
    submissions: (assignmentId: string) => `/teacher/assignments/${assignmentId}/submissions`,

    submissionDetail: (assignmentId: string, submissionId: string) =>
      `/teacher/assignments/${assignmentId}/submissions/${submissionId}`,

    gradeSubmission: (assignmentId: string, submissionId: string) =>
      `/teacher/assignments/${assignmentId}/submissions/${submissionId}/grade`,
  },

  adminUsers: {
    base: "/admin/users",
    updateStatus: (userId: string) => `/admin/users/${userId}/status`,
  },

  teacherApplications: {
    base: "/teacher-applications",
    pending: "/teacher-applications/pending",
    myApplication: "/teacher-applications/my-application",
    uploadUrl: "/teacher-applications/upload-url",
    approve: (applicationId: string) => `/teacher-applications/${applicationId}/approve`,
    reject: (applicationId: string) => `/teacher-applications/${applicationId}/reject`,
  },

  courseProgress: {
    myProgress: "/course-progress/my-progress",

    recordAccess: (courseId: string, lessonId: string) =>
      `/course-progress/${courseId}/lessons/${lessonId}/access`,

    completeLesson: (courseId: string, lessonId: string) =>
      `/course-progress/${courseId}/lessons/${lessonId}/complete`,

    videoProgress: (courseId: string, lessonId: string) =>
      `/course-progress/${courseId}/lessons/${lessonId}/video-progress`,
  },

  writtenAssignments: {
    // TEACHER
    byLesson: (lessonId: string) => `/lessons/${lessonId}/written-assignments`,

    teacher: {
      all: "/written-assignments/teacher",

      submissions: (writtenAssignmentId: string) =>
        `/written-assignments/${writtenAssignmentId}/submissions`,

      downloadUrl: (submissionId: string) =>
        `/written-assignments/submissions/${submissionId}/download-url`,

      review: (submissionId: string) => `/written-assignments/submissions/${submissionId}/review`,
    },

    // STUDENT AND ENROLLED TEACHER
    student: {
      byCourse: (courseId: string) => `/courses/${courseId}/student/written-assignments`,

      uploadUrl: (writtenAssignmentId: string) =>
        `/written-assignments/${writtenAssignmentId}/upload-url`,

      confirmSubmission: (writtenAssignmentId: string) =>
        `/written-assignments/${writtenAssignmentId}/submissions`,
    },
  },

  reviews: {
    create: (courseId: string) => `/courses/${courseId}/reviews`,

    getByCourse: (courseId: string) => `/courses/${courseId}/reviews`,

    getMine: (courseId: string) => `/courses/${courseId}/reviews/me`,

    update: (reviewId: string) => `/reviews/${reviewId}`,

    delete: (reviewId: string) => `/reviews/${reviewId}`,

    getAll: "/admin/reviews",

    adminDelete: (reviewId: string) => `/admin/reviews/${reviewId}`,
  },

  wishlist: {
    add: (courseId: string) => `/wishlist/${courseId}`,

    remove: (courseId: string) => `/wishlist/${courseId}`,

    getMine: "/wishlist",

    getStatus: (courseId: string) => `/wishlist/${courseId}/status`,
  },

  coupons: {
    create: "/admin/coupons",

    getAll: "/admin/coupons",

    getById: (couponId: string) => `/admin/coupons/${couponId}`,

    update: (couponId: string) => `/admin/coupons/${couponId}`,

    updateStatus: (couponId: string) => `/admin/coupons/${couponId}/status`,

    getRedemptions: (couponId: string) => `/admin/coupons/${couponId}/redemptions`,

    validate: "/coupons/validate",

    getAvailable: (courseId: string) => `/coupons/courses/${courseId}/available`,
  },

  // ============================================
  // STUDENT WALLET
  // ============================================

  studentWallet: {
    getWallet: "/student-wallet",

    getTransactions: "/student-wallet/transactions",

    createRechargeOrder: "/student-wallet/recharges/order",

    verifyRecharge: "/student-wallet/recharges/verify",
  },

  // ============================================
  // TEACHER FINANCE
  // ============================================

  teacherFinance: {
    getSummary: "/teacher/finance/summary",

    getEarnings: "/teacher/finance/earnings",

    getWallet: "/teacher/finance/wallet",

    getWalletTransactions: "/teacher/finance/wallet/transactions",

    getPayouts: "/teacher/finance/payouts",

    createPayout: "/teacher/finance/payouts",
  },

  // ============================================
  // ADMIN FINANCE
  // ============================================

  adminFinance: {
    getSummary: "/admin/finance/summary",

    getEarnings: "/admin/finance/earnings",

    getPayouts: "/admin/finance/payouts",

    approvePayout: (payoutId: string) => `/admin/finance/payouts/${payoutId}/approve`,

    rejectPayout: (payoutId: string) => `/admin/finance/payouts/${payoutId}/reject`,

    settlePayout: (payoutId: string) => `/admin/finance/payouts/${payoutId}/settle`,
  },

  // ============================================
  // ADMIN LIVE SESSION SETTLEMENT
  // ============================================

  // ============================================
  // ADMIN LIVE SESSION SETTLEMENT
  // ============================================

  adminLiveSessionSettlements: {
    getReviews: "/admin/live-sessions/settlement-reviews",

    getReviewDetails: (liveSessionId: string) =>
      `/admin/live-sessions/settlement-reviews/${liveSessionId}`,

    approveSettlement: (liveSessionId: string) =>
      `/admin/live-sessions/settlement-reviews/${liveSessionId}/approve`,

    rejectSettlement: (liveSessionId: string) =>
      `/admin/live-sessions/settlement-reviews/${liveSessionId}/reject`,
  },

  // ============================================
  // TEACHER LIVE SESSIONS
  // ============================================

  teacherLiveSessions: {
    base: "/teacher/live-sessions",

    byId: (liveSessionId: string) => `/teacher/live-sessions/${liveSessionId}`,

    publish: (liveSessionId: string) => `/teacher/live-sessions/${liveSessionId}/publish`,

    cancel: (liveSessionId: string) => `/teacher/live-sessions/${liveSessionId}/cancel`,

    start: (liveSessionId: string) => `/teacher/live-sessions/${liveSessionId}/start`,

    end: (liveSessionId: string) => `/teacher/live-sessions/${liveSessionId}/end`,

    attendance: (liveSessionId: string) => `/teacher/live-sessions/${liveSessionId}/attendance`,

    requestEarningsRelease: (liveSessionId: string) =>
      `/teacher/live-sessions/${liveSessionId}/earnings-release-request`,
  },

  // ============================================
  // PUBLIC LIVE SESSIONS
  // ============================================

  liveSessions: {
    base: "/live-sessions",

    byId: (liveSessionId: string) => `/live-sessions/${liveSessionId}`,

    reserve: (liveSessionId: string) => `/live-sessions/${liveSessionId}/reserve`,

    myBookings: "/live-sessions/my-bookings",

    bookingById: (bookingId: string) => `/live-sessions/bookings/${bookingId}`,

    checkout: (bookingId: string) => `/live-sessions/bookings/${bookingId}/checkout`,

    verifyPayment: (bookingId: string) => `/live-sessions/bookings/${bookingId}/verify`,

    cancelReservation: (bookingId: string) => `/live-sessions/bookings/${bookingId}/reservation`,

    cancelBooking: (bookingId: string) => `/live-sessions/bookings/${bookingId}/cancel`,

    classroomAccess: (liveSessionId: string) => `/live-sessions/${liveSessionId}/classroom-access`,
  },

  // ============================================
  // REFUNDS
  // ============================================

  refunds: {
    getMine: "/refunds/my",

    refresh: (refundId: string) => `/refunds/${refundId}/refresh`,
  },

  certificates: {
    getMine: "/certificates/me",

    getAll: "/certificates/admin",

    verify: (verificationId: string) =>
      `/certificates/verify/${encodeURIComponent(
        verificationId,
      )}`,

    download: (verificationId: string) =>
      `/certificates/${encodeURIComponent(
        verificationId,
      )}/download`,

    revoke: (verificationId: string) =>
      `/certificates/${encodeURIComponent(
        verificationId,
      )}/revoke`,
  },

  // ============================================
  // SUBSCRIPTIONS
  // ============================================

  subscriptions: {
    // LEARNER

    getPlans: "/subscriptions/plans",

    getMine: "/subscriptions/me",

    createOrder: "/subscriptions/create-order",

    verifyPayment: "/subscriptions/verify-payment",

    purchaseWithWallet: "/subscriptions/purchase-with-wallet",

    getPayments: "/subscriptions/payments",

    refreshPayment: (paymentId: string) =>
      `/subscriptions/payments/${encodeURIComponent(paymentId)}/refresh`,

    cancelPayment: (paymentId: string) =>
      `/subscriptions/payments/${encodeURIComponent(paymentId)}/cancel`,

    // ADMIN

    getAllPlans: "/subscriptions/admin/plans",

    savePlan: (billingPeriod: "monthly" | "yearly") =>
      `/subscriptions/admin/plans/${billingPeriod}`,

    getAllSubscriptions: "/subscriptions/admin",
  },
} as const;
