import { LiveSessionBooking } from "../../domain/entities/LiveSessionBooking";

import { LiveSession } from "../../domain/entities/LiveSession";

import { LiveSessionBookingPolicy } from "../../domain/policies/LiveSessionBookingPolicy";

import { LiveSessionBookingResponseDTO } from "../dtos/liveSessions/LiveSessionBookingResponseDTO";

import type {
  BookedLiveSessionSummaryDTO,
  MyLiveSessionBookingResponseDTO,
} from "../dtos/liveSessions/MyLiveSessionBookingResponseDTO";

export class LiveSessionBookingResponseMapper {
  // ============================================
  // BASIC BOOKING RESPONSE
  // ============================================

  static toDTO(
    booking: LiveSessionBooking,

    now: Date = new Date(),
  ): LiveSessionBookingResponseDTO {
    if (!booking.bookingId) {
      throw new Error("Booking identity is missing");
    }

    return {
      bookingId: booking.bookingId,

      liveSessionId: booking.liveSessionId,

      reservationAttemptId: booking.reservationAttemptId,

      amount: booking.amount,

      currency: booking.currency,

      status: booking.status,

      reservationExpiresAt:
        booking.reservationExpiresAt?.toISOString() ?? null,

      isReservationExpired:
        LiveSessionBookingPolicy.isReservationExpired(
          booking,
          now,
        ),

      bookedAt:
        booking.bookedAt?.toISOString() ?? null,

      cancelledAt:
        booking.cancelledAt?.toISOString() ?? null,

      cancellationReason:
        booking.cancellationReason ?? null,

      refundedAt:
        booking.refundedAt?.toISOString() ?? null,

      createdAt: booking.createdAt.toISOString(),

      updatedAt: booking.updatedAt.toISOString(),
    };
  }

  // ============================================
  // BASIC BOOKING LIST
  // ============================================

  static toDTOList(
    bookings: LiveSessionBooking[],
  ): LiveSessionBookingResponseDTO[] {
    const now = new Date();

    return bookings.map((booking) =>
      this.toDTO(booking, now),
    );
  }

  // ============================================
  // BOOKED SESSION SUMMARY
  // ============================================

  static toSessionSummaryDTO(
    session: LiveSession,

    teacherName: string | null,
  ): BookedLiveSessionSummaryDTO {
    if (!session.liveSessionId) {
      throw new Error(
        "Live session identity is missing",
      );
    }

    return {
      liveSessionId: session.liveSessionId,

      teacherId: session.teacherId,

      teacherName,

      title: session.title,

      language: session.language,

      scheduledStartAt:
        session.scheduledStartAt.toISOString(),

      scheduledEndAt:
        session.scheduledEndAt.toISOString(),

      durationMinutes: session.durationMinutes,

      status: session.status,
    };
  }

  // ============================================
  // ENRICHED LEARNER BOOKING RESPONSE
  // ============================================

  static toMyBookingDTO(
    booking: LiveSessionBooking,

    session: LiveSession | null,

    teacherName: string | null,

    now: Date = new Date(),
  ): MyLiveSessionBookingResponseDTO {
    return {
      ...this.toDTO(booking, now),

      hasCheckoutIntent:
        LiveSessionBookingPolicy.hasCheckoutIntent(
          booking,
        ),

      session: session
        ? this.toSessionSummaryDTO(
          session,

          teacherName,
        )
        : null,
    };
  }
}