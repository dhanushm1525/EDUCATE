import { LiveSessionResponseDTO } from "./LiveSessionResponseDTO";

import { LiveSessionPaginationDTO } from "./LiveSessionListDTO";

import { LiveSessionBookingStatus } from "../../../shared/enums/LiveSessionBookingStatus";

import { PaymentStatus } from "../../../domain/entities/Payment";

import { EarningStatus } from "../../../shared/enums/EarningStatus";

import { RefundStatus } from "../../../shared/enums/RefundStatus";

// ============================================
// REVIEW DETAILS QUERY
// ============================================

export interface GetAdminLiveSessionSettlementReviewDetailsDTO {
    page: number;

    limit: number;
}

// ============================================
// TEACHER ATTENDANCE INTERVAL
// ============================================

export interface AdminSettlementAttendanceIntervalDTO {
    intervalId: string;

    joinedAt: string;

    leftAt: string | null;

    durationSeconds: number | null;
}

// ============================================
// TEACHER ATTENDANCE SUMMARY
// ============================================

export interface AdminSettlementHostAttendanceDTO {
    attendanceId: string;

    firstJoinedAt: string | null;

    lastLeftAt: string | null;

    totalDurationSeconds: number;

    requiredDurationSeconds: number;

    attendancePercentage: number;

    totalIntervals: number;

    openIntervals: number;

    intervals: AdminSettlementAttendanceIntervalDTO[];
}

// ============================================
// LEARNER ATTENDANCE SUMMARY
// ============================================

export interface AdminSettlementLearnerAttendanceDTO {
    firstJoinedAt: string | null;

    lastLeftAt: string | null;

    totalDurationSeconds: number;
}

// ============================================
// PAYMENT DETAILS
// ============================================

export interface AdminSettlementPaymentDTO {
    paymentId: string;

    amount: number;

    currency: string;

    status: PaymentStatus;

    paidAt: string | null;
}

// ============================================
// TEACHER EARNING DETAILS
// ============================================

export interface AdminSettlementEarningDTO {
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

export interface AdminSettlementRefundDTO {
    refundId: string;

    amount: number;

    currency: "INR";

    status: RefundStatus;

    reason: string;

    requestedAt: string;

    processedAt: string | null;
}

// ============================================
// INDIVIDUAL BOOKING REVIEW DETAILS
// ============================================

export interface AdminSettlementBookingDTO {
    bookingId: string;

    learnerId: string;

    learnerName: string | null;

    status: LiveSessionBookingStatus;

    amount: number;

    currency: "INR";

    bookedAt: string | null;

    attendance: AdminSettlementLearnerAttendanceDTO | null;

    payment: AdminSettlementPaymentDTO | null;

    earning: AdminSettlementEarningDTO | null;

    refunds: AdminSettlementRefundDTO[];
}

// ============================================
// ADMINISTRATIVE REVIEW INFORMATION
// ============================================

export interface AdminSettlementReviewDecisionDTO {
  reviewedBy: string | null;

  reviewedAt: string | null;

  reason: string | null;
}

// ============================================
// COMPLETE ADMIN REVIEW DETAILS RESPONSE
// ============================================

// ============================================
// COMPLETE ADMIN REVIEW DETAILS RESPONSE
// ============================================

export interface AdminLiveSessionSettlementReviewDetailsResponseDTO {
  liveSession: LiveSessionResponseDTO;

  teacherName: string | null;

  hostAttendance: AdminSettlementHostAttendanceDTO | null;

  administrativeReview: AdminSettlementReviewDecisionDTO | null;

  bookings: AdminSettlementBookingDTO[];

  pagination: LiveSessionPaginationDTO;
}