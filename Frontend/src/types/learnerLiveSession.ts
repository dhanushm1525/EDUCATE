import type { LiveSessionPagination, LiveSessionPaginationQuery } from "./liveSession";
import type { LiveSessionStatus } from "./liveSession";
// ============================================
// PUBLIC LIVE SESSION TEACHER
// ============================================

export interface PublicLiveSessionTeacher {
  teacherId: string;

  firstName: string;

  lastName: string;

  profileImageUrl: string | null;
}

// ============================================
// PUBLIC LIVE SESSION CATEGORY
// ============================================

export interface PublicLiveSessionCategory {
  categoryId: string;

  name: string;
}

// ============================================
// PUBLIC LIVE SESSION
// ============================================

export interface PublicLiveSession {
  liveSessionId: string;

  teacherId: string;

  categoryId: string;

  teacher: PublicLiveSessionTeacher | null;

  category: PublicLiveSessionCategory | null;

  title: string;

  description: string;

  thumbnailUrl: string | null;

  language: string;

  objectives: string[];

  requirements: string[];

  // Monetary values are stored in paise.

  price: number;

  currency: "INR";

  scheduledStartAt: string;

  scheduledEndAt: string;

  durationMinutes: number;

  maxParticipants: number;

  availableSeats: number;

  isSoldOut: boolean;
}

// ============================================
// PUBLIC LIVE SESSION SORT OPTIONS
// ============================================

export type PublicLiveSessionSortBy = "upcoming" | "price_asc" | "price_desc";

// ============================================
// PUBLIC LIVE SESSION FILTERS
// ============================================

export interface PublicLiveSessionFilters extends LiveSessionPaginationQuery {
  search?: string;

  categoryId?: string;

  language?: string;

  // Price filters use paise.

  minPrice?: number;

  maxPrice?: number;

  scheduledFrom?: string;

  scheduledTo?: string;

  availableSeatsOnly?: boolean;

  sortBy?: PublicLiveSessionSortBy;
}

// ============================================
// PUBLIC LIVE SESSION LIST
// ============================================

export interface PublicLiveSessionListResult {
  sessions: PublicLiveSession[];

  pagination: LiveSessionPagination;
}

// ============================================
// LIVE SESSION BOOKING STATUS
// ============================================

export type LiveSessionBookingStatus =
  "reserved" | "confirmed" | "expired" | "cancelled" | "refund_pending" | "refunded";

// ============================================
// REFUND STATUS
// ============================================

export type LiveSessionRefundStatus = "requested" | "processing" | "processed" | "failed";

// ============================================
// LIVE SESSION BOOKING
// ============================================

export interface LiveSessionBooking {
  bookingId: string;

  liveSessionId: string;

  reservationAttemptId: string;

  amount: number;

  currency: "INR";

  status: LiveSessionBookingStatus;

  reservationExpiresAt: string | null;

  isReservationExpired: boolean;

  bookedAt: string | null;

  cancelledAt: string | null;

  cancellationReason: string | null;

  refundedAt: string | null;

  createdAt: string;

  updatedAt: string;
}

// ============================================
// LIVE SESSION RESERVATION
// ============================================

export interface LiveSessionReservation {
  bookingId: string;

  liveSessionId: string;

  reservationAttemptId: string;

  amount: number;

  currency: "INR";

  status: "reserved";

  reservationExpiresAt: string;

  alreadyReserved: boolean;
}

// ============================================
// MY BOOKING FILTERS
// ============================================

export interface MyLiveSessionBookingFilters extends LiveSessionPaginationQuery {
  status?: LiveSessionBookingStatus;
}

// ============================================
// MY BOOKINGS RESPONSE
// ============================================

export interface MyLiveSessionBookingsResult {
  bookings: MyLiveSessionBooking[];

  pagination: LiveSessionPagination;
}

// ============================================
// CREATE CHECKOUT ORDER REQUEST
// ============================================

export interface CreateLiveSessionCheckoutRequest {
  reservationAttemptId: string;
}

// ============================================
// CHECKOUT ORDER RESPONSE
// ============================================

export interface LiveSessionCheckoutOrder {
  checkoutIntentId: string;

  bookingId: string;

  liveSessionId: string;

  reservationAttemptId: string;

  paymentId: string;

  razorpayOrderId: string;

  razorpayKeyId: string;

  amount: number;

  currency: "INR";

  reservationExpiresAt: string;

  alreadyCreated: boolean;
}

// ============================================
// VERIFY PAYMENT REQUEST
// ============================================

export interface VerifyLiveSessionPaymentRequest {
  razorpayOrderId: string;

  razorpayPaymentId: string;

  razorpaySignature: string;
}

// ============================================
// COMMON PAYMENT VERIFICATION RESULT
// ============================================

interface BaseLiveSessionPaymentResult {
  paymentId: string;

  bookingId: string;

  liveSessionId: string;

  alreadyProcessed: boolean;
}

// ============================================
// PAYMENT CONFIRMED
// ============================================

export interface ConfirmedLiveSessionPaymentResult extends BaseLiveSessionPaymentResult {
  outcome: "confirmed";
}

// ============================================
// PAYMENT REQUIRES REFUND
// ============================================

export interface RefundRequiredLiveSessionPaymentResult extends BaseLiveSessionPaymentResult {
  outcome: "refund_pending" | "refunded";

  refundId: string;

  refundStatus: LiveSessionRefundStatus;
}

// ============================================
// PAYMENT VERIFICATION RESULT
// ============================================

export type VerifyLiveSessionPaymentResult =
  ConfirmedLiveSessionPaymentResult | RefundRequiredLiveSessionPaymentResult;

// ============================================
// CANCEL UNPAID RESERVATION RESULT
// ============================================

export interface CancelLiveSessionReservationResult {
  booking: LiveSessionBooking;

  alreadyReleased: boolean;
}

// ============================================
// CANCEL PAID BOOKING REQUEST
// ============================================

export interface CancelLiveSessionBookingRequest {
  reservationAttemptId: string;

  reason: string;
}

// ============================================
// CANCEL PAID BOOKING RESULT
// ============================================

export interface CancelLiveSessionBookingResult {
  bookingId: string;

  liveSessionId: string;

  refundId: string;

  bookingStatus: "refund_pending" | "refunded";

  refundStatus: LiveSessionRefundStatus;

  alreadyCancelled: boolean;
}

// ============================================
// CLASSROOM ROLE
// ============================================

export type LiveSessionClassroomRole = "host" | "participant";

// ============================================
// CLASSROOM ACCESS
// ============================================

export interface LiveSessionClassroomAccess {
  liveSessionId: string;

  roomId: string;

  title: string;

  userId: string;

  teacherId: string;

  displayName: string;

  classroomRole: LiveSessionClassroomRole;

  bookingId: string | null;

  status: "live";

  startedAt: string;
}


// ============================================
// BOOKED LIVE SESSION SUMMARY
// ============================================

export interface BookedLiveSessionSummary {
  liveSessionId: string;

  teacherId: string;

  teacherName: string | null;

  title: string;

  language: string;

  scheduledStartAt: string;

  scheduledEndAt: string;

  durationMinutes: number;

  status: LiveSessionStatus;
}

// ============================================
// ENRICHED LEARNER BOOKING
// ============================================

export interface MyLiveSessionBooking
  extends LiveSessionBooking {
  hasCheckoutIntent: boolean;

  session: BookedLiveSessionSummary | null;
}