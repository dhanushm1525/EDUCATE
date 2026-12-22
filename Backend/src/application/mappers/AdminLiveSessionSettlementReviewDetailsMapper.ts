import {
    LiveSessionSettlementReviewDetails,
    LiveSessionSettlementReviewBooking,
    LiveSessionSettlementReviewHostAttendance,
} from "../../domain/repositories/liveSessionRepositories/ILiveSessionSettlementReviewRepository";

import {
    AdminLiveSessionSettlementReviewDetailsResponseDTO,
    AdminSettlementHostAttendanceDTO,
    AdminSettlementBookingDTO,
} from "../dtos/liveSessions/AdminLiveSessionSettlementReviewDetailsDTO";

import { LiveSession } from "../../domain/entities/LiveSession";

import { LiveSessionCompletionPolicy } from "../../domain/policies/LiveSessionCompletionPolicy";

import { LiveSessionResponseMapper } from "./LiveSessionResponseMapper";

export class AdminLiveSessionSettlementReviewDetailsMapper {
    // ============================================
    // MAP COMPLETE REVIEW DETAILS
    // ============================================

    static toDTO(
        details: LiveSessionSettlementReviewDetails,

        page: number,

        limit: number,
    ): AdminLiveSessionSettlementReviewDetailsResponseDTO {
        return {
            liveSession:
                LiveSessionResponseMapper.toDTO(
                    details.liveSession,
                ),

            teacherName: details.teacherName,

            // ============================================
            // ADMINISTRATIVE REVIEW INFORMATION
            // ============================================

            administrativeReview:
                details.liveSession.completionReviewedBy !== undefined ||
                    details.liveSession.completionReviewedAt !== undefined ||
                    details.liveSession.completionReviewReason !== undefined
                    ? {
                        reviewedBy:
                            details.liveSession.completionReviewedBy ?? null,

                        reviewedAt: this.formatDate(
                            details.liveSession.completionReviewedAt,
                        ),

                        reason:
                            details.liveSession.completionReviewReason ?? null,
                    }
                    : null,

            hostAttendance: details.hostAttendance
                ? this.mapHostAttendance(
                    details.liveSession,

                    details.hostAttendance,
                )
                : null,

            bookings: details.bookings.map(
                (booking) =>
                    this.mapBooking(booking),
            ),

            pagination: {
                page,

                limit,

                total: details.totalBookings,

                totalPages: Math.ceil(
                    details.totalBookings / limit,
                ),
            },
        };
    }

    // ============================================
    // MAP HOST ATTENDANCE
    // ============================================

    private static mapHostAttendance(
        liveSession: LiveSession,

        hostAttendance: LiveSessionSettlementReviewHostAttendance,
    ): AdminSettlementHostAttendanceDTO {
        const attendance =
            hostAttendance.attendance;

        const evaluation =
            LiveSessionCompletionPolicy.evaluate(
                liveSession,

                attendance,
            );

        const scheduledDurationSeconds =
            liveSession.durationMinutes * 60;

        const attendancePercentage =
            scheduledDurationSeconds > 0 &&
                Number.isFinite(scheduledDurationSeconds) &&
                Number.isFinite(
                    attendance.totalDurationSeconds,
                ) &&
                attendance.totalDurationSeconds >= 0
                ? Math.round(
                    (
                        attendance.totalDurationSeconds /
                        scheduledDurationSeconds
                    ) * 10000,
                ) / 100
                : 0;

        return {
            attendanceId: this.requireId(
                attendance.attendanceId,

                "Host attendance",
            ),

            firstJoinedAt: this.formatDate(
                attendance.firstJoinedAt,
            ),

            lastLeftAt: this.formatDate(
                attendance.lastLeftAt,
            ),

            totalDurationSeconds:
                attendance.totalDurationSeconds,

            requiredDurationSeconds:
                evaluation.requiredDurationSeconds,

            attendancePercentage,

            totalIntervals:
                hostAttendance.totalIntervals,

            openIntervals:
                hostAttendance.openIntervals,

            intervals: hostAttendance.intervals.map(
                (interval) => ({
                    intervalId: this.requireId(
                        interval.intervalId,

                        "Attendance interval",
                    ),

                    joinedAt:
                        interval.joinedAt.toISOString(),

                    leftAt: this.formatDate(
                        interval.leftAt,
                    ),

                    durationSeconds:
                        interval.durationSeconds ?? null,
                }),
            ),
        };
    }

    // ============================================
    // MAP INDIVIDUAL BOOKING
    // ============================================

    private static mapBooking(
        details: LiveSessionSettlementReviewBooking,
    ): AdminSettlementBookingDTO {
        const {
            booking,

            learnerName,

            attendance,

            payment,

            earning,

            refunds,
        } = details;

        return {
            bookingId: this.requireId(
                booking.bookingId,

                "Live session booking",
            ),

            learnerId: booking.userId,

            learnerName,

            status: booking.status,

            amount: booking.amount,

            currency: booking.currency,

            bookedAt: this.formatDate(
                booking.bookedAt,
            ),

            // ========================================
            // LEARNER ATTENDANCE
            // ========================================

            attendance: attendance
                ? {
                    firstJoinedAt: this.formatDate(
                        attendance.firstJoinedAt,
                    ),

                    lastLeftAt: this.formatDate(
                        attendance.lastLeftAt,
                    ),

                    totalDurationSeconds:
                        attendance.totalDurationSeconds,
                }
                : null,

            // ========================================
            // PAYMENT DETAILS
            // ========================================

            payment: payment
                ? {
                    paymentId: this.requireId(
                        payment.paymentId,

                        "Payment",
                    ),

                    amount: payment.amount,

                    currency: payment.currency,

                    status: payment.status,

                    paidAt: this.formatDate(
                        payment.paidAt,
                    ),
                }
                : null,

            // ========================================
            // TEACHER EARNING DETAILS
            // ========================================

            earning: earning
                ? {
                    earningId: this.requireId(
                        earning.earningId,

                        "Teacher earning",
                    ),

                    grossAmount: earning.grossAmount,

                    commissionPercentage:
                        earning.commissionPercentage,

                    commissionAmount:
                        earning.commissionAmount,

                    teacherAmount:
                        earning.teacherAmount,

                    currency: earning.currency,

                    status: earning.status,

                    availableAt: this.formatDate(
                        earning.availableAt,
                    ),

                    reversedAt: this.formatDate(
                        earning.reversedAt,
                    ),
                }
                : null,

            // ========================================
            // REFUND DETAILS
            // ========================================

            refunds: refunds.map(
                (refund) => ({
                    refundId: this.requireId(
                        refund.refundId,

                        "Refund",
                    ),

                    amount: refund.amount,

                    currency: refund.currency,

                    status: refund.status,

                    reason: refund.reason,

                    requestedAt:
                        refund.requestedAt.toISOString(),

                    processedAt: this.formatDate(
                        refund.processedAt,
                    ),
                }),
            ),
        };
    }

    // ============================================
    // FORMAT OPTIONAL DATE
    // ============================================

    private static formatDate(
        value?: Date | null,
    ): string | null {
        if (
            !(value instanceof Date) ||
            !Number.isFinite(value.getTime())
        ) {
            return null;
        }

        return value.toISOString();
    }

    // ============================================
    // VALIDATE PERSISTED ENTITY ID
    // ============================================

    private static requireId(
        id: string | undefined,

        entityName: string,
    ): string {
        if (!id) {
            throw new Error(
                `Persisted ${entityName} ID is missing`,
            );
        }

        return id;
    }
}