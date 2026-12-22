import { LiveSession } from "../../entities/LiveSession";

import { LiveSessionAttendance } from "../../entities/LiveSessionAttendance";

import { AttendanceInterval } from "../../entities/AttendanceInterval";

import { LiveSessionBooking } from "../../entities/LiveSessionBooking";

import { LiveSessionPayment } from "../../entities/Payment";

import { TeacherEarning } from "../../entities/TeacherEarning";

import { Refund } from "../../entities/Refund";

// ============================================
// SETTLEMENT REVIEW QUERY
// ============================================

export interface LiveSessionSettlementReviewQuery {
    page: number;

    limit: number;
}

// ============================================
// HOST ATTENDANCE DETAILS
// ============================================

export interface LiveSessionSettlementReviewHostAttendance {
    attendance: LiveSessionAttendance;

    intervals: AttendanceInterval[];

    totalIntervals: number;

    openIntervals: number;
}

// ============================================
// INDIVIDUAL BOOKING REVIEW DETAILS
// ============================================

export interface LiveSessionSettlementReviewBooking {
    booking: LiveSessionBooking;

    learnerName: string | null;

    attendance: LiveSessionAttendance | null;

    payment: LiveSessionPayment | null;

    earning: TeacherEarning | null;

    refunds: Refund[];
}

// ============================================
// COMPLETE SETTLEMENT REVIEW DETAILS
// ============================================

export interface LiveSessionSettlementReviewDetails {
    liveSession: LiveSession;

    teacherName: string | null;

    hostAttendance: LiveSessionSettlementReviewHostAttendance | null;

    bookings: LiveSessionSettlementReviewBooking[];

    totalBookings: number;
}

// ============================================
// SETTLEMENT REVIEW REPOSITORY INTERFACE
// ============================================

export interface ILiveSessionSettlementReviewRepository {
    findDetails(
        liveSessionId: string,

        query: LiveSessionSettlementReviewQuery,
    ): Promise<LiveSessionSettlementReviewDetails | null>;
}