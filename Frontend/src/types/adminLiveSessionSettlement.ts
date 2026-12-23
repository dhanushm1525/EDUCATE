import type {
  LiveSession,
  LiveSessionListResult,
  LiveSessionPagination,
  LiveSessionPaginationQuery,
} from "./liveSession";

import type {
  LiveSessionBookingStatus,
} from "./learnerLiveSession";

import type { PaymentStatus } from "./payment";

import type { EarningStatus } from "./finance";

import type { RefundStatus } from "./refund";

import type { LiveSessionRefundSummary } from "./liveSession";

// ============================================
// ADMIN REVIEW LIST FILTERS
// ============================================

export interface AdminLiveSessionSettlementReviewFilters
  extends LiveSessionPaginationQuery {
  search?: string;

  teacherId?: string;

  categoryId?: string;

  scheduledFrom?: string;

  scheduledTo?: string;
}

// ============================================
// ADMIN REVIEW LIST RESULT
// ============================================

export type AdminLiveSessionSettlementReviewListResult =
  LiveSessionListResult;

// ============================================
// TEACHER ATTENDANCE INTERVAL
// ============================================

export interface AdminSettlementAttendanceInterval {
  intervalId: string;

  joinedAt: string;

  leftAt: string | null;

  durationSeconds: number | null;
}

// ============================================
// TEACHER ATTENDANCE
// ============================================

export interface AdminSettlementHostAttendance {
  attendanceId: string;

  firstJoinedAt: string | null;

  lastLeftAt: string | null;

  totalDurationSeconds: number;

  requiredDurationSeconds: number;

  attendancePercentage: number;

  totalIntervals: number;

  openIntervals: number;

  intervals: AdminSettlementAttendanceInterval[];
}

// ============================================
// LEARNER ATTENDANCE
// ============================================

export interface AdminSettlementLearnerAttendance {
  firstJoinedAt: string | null;

  lastLeftAt: string | null;

  totalDurationSeconds: number;
}

// ============================================
// PAYMENT DETAILS
// ============================================

export interface AdminSettlementPayment {
  paymentId: string;

  amount: number;

  currency: string;

  status: PaymentStatus;

  paidAt: string | null;
}

// ============================================
// TEACHER EARNINGS
// ============================================

export interface AdminSettlementEarning {
  earningId: string;

  grossAmount: number;

  commissionPercentage: number;

  commissionAmount: number;

  teacherAmount: number;

  currency: "INR";

  status: EarningStatus;

  availableAt: string | null;

  reversedAt: string | null;
}

// ============================================
// REFUND DETAILS
// ============================================

export interface AdminSettlementRefund {
  refundId: string;

  amount: number;

  currency: "INR";

  status: RefundStatus;

  reason: string;

  requestedAt: string;

  processedAt: string | null;
}

// ============================================
// INDIVIDUAL BOOKING
// ============================================

export interface AdminSettlementBooking {
  bookingId: string;

  learnerId: string;

  learnerName: string | null;

  status: LiveSessionBookingStatus;

  amount: number;

  currency: "INR";

  bookedAt: string | null;

  attendance: AdminSettlementLearnerAttendance | null;

  payment: AdminSettlementPayment | null;

  earning: AdminSettlementEarning | null;

  refunds: AdminSettlementRefund[];
}

// ============================================
// ADMINISTRATIVE REVIEW DECISION
// ============================================

export interface AdminSettlementReviewDecision {
  reviewedBy: string | null;

  reviewedAt: string | null;

  reason: string | null;
}

// ============================================
// REVIEW DETAILS RESPONSE
// ============================================

export interface AdminLiveSessionSettlementReviewDetailsResult {
  liveSession: LiveSession;

  teacherName: string | null;

  hostAttendance: AdminSettlementHostAttendance | null;

  administrativeReview: AdminSettlementReviewDecision | null;

  bookings: AdminSettlementBooking[];

  pagination: LiveSessionPagination;
}

// ============================================
// SETTLEMENT APPROVAL REQUEST
// ============================================

export interface ApproveAdminLiveSessionSettlementRequest {
  reason: string;

  expectedUpdatedAt: string;
}

// ============================================
// SETTLEMENT APPROVAL RESULT
// ============================================

export interface AdminLiveSessionSettlementApprovalResult {
  liveSession: LiveSession;

  administrativeReview: AdminSettlementReviewDecision;

  outcome: "approved" | "already_approved";

  releasedBookingCount: number;

  releasedAmount: number;
}


// ============================================
// ADMIN SETTLEMENT REJECTION REQUEST
// ============================================

export interface RejectAdminLiveSessionSettlementRequest {
  reason: string;

  expectedUpdatedAt: string;
}

// ============================================
// ADMIN SETTLEMENT REJECTION OUTCOME
// ============================================

export type AdminLiveSessionSettlementRejectionOutcome =
  | "rejected"
  | "already_rejected";

// ============================================
// ADMIN SETTLEMENT REJECTION RESULT
// ============================================

export interface AdminLiveSessionSettlementRejectionResult {
  liveSession: LiveSession;

  administrativeReview: AdminSettlementReviewDecision;

  outcome: AdminLiveSessionSettlementRejectionOutcome;

  refundRequestedBookingCount: number;

  refundRequestedAmount: number;

  refunds: LiveSessionRefundSummary;
}