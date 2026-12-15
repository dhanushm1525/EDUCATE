import { apiClient } from "./apiClient";

import { API_ROUTES } from "../constants/apiRoutes";

import type {
  LiveSessionApiResponse,
  LiveSessionPagination,
} from "../types/liveSession";

import type {
  PublicLiveSession,
  PublicLiveSessionFilters,
  MyLiveSessionBooking,
  MyLiveSessionBookingFilters,
  LiveSessionReservation,
  LiveSessionCheckoutOrder,
  CreateLiveSessionCheckoutRequest,
  VerifyLiveSessionPaymentRequest,
  VerifyLiveSessionPaymentResult,
  CancelLiveSessionReservationResult,
  CancelLiveSessionBookingRequest,
  CancelLiveSessionBookingResult,
  LiveSessionClassroomAccess,
} from "../types/learnerLiveSession";

export const liveSessionService = {
  // ============================================
  // GET PUBLISHED LIVE SESSIONS
  // ============================================

  async getPublished(
    filters: PublicLiveSessionFilters = {},
  ): Promise<{
    sessions: PublicLiveSession[];

    pagination: LiveSessionPagination;
  }> {
    const response = await apiClient.get<
      LiveSessionApiResponse<{
        sessions: PublicLiveSession[];

        pagination: LiveSessionPagination;
      }>
    >(API_ROUTES.liveSessions.base, {
      params: filters,
    });

    return response.data.data;
  },

  // ============================================
  // GET PUBLISHED LIVE SESSION DETAILS
  // ============================================

  async getPublishedById(
    liveSessionId: string,
  ): Promise<PublicLiveSession> {
    const response = await apiClient.get<
      LiveSessionApiResponse<PublicLiveSession>
    >(
      API_ROUTES.liveSessions.byId(liveSessionId),
    );

    return response.data.data;
  },

  // ============================================
  // RESERVE LIVE SESSION
  // ============================================

  async reserve(
    liveSessionId: string,
  ): Promise<LiveSessionReservation> {
    const response = await apiClient.post<
      LiveSessionApiResponse<LiveSessionReservation>
    >(
      API_ROUTES.liveSessions.reserve(liveSessionId),
    );

    return response.data.data;
  },

  // ============================================
  // GET MY LIVE SESSION BOOKINGS
  // ============================================

  async getMyBookings(
    filters: MyLiveSessionBookingFilters = {},
  ): Promise<{
    bookings: MyLiveSessionBooking[];

    pagination: LiveSessionPagination;
  }> {
    const response = await apiClient.get<
      LiveSessionApiResponse<{
        bookings: MyLiveSessionBooking[];

        pagination: LiveSessionPagination;
      }>
    >(
      API_ROUTES.liveSessions.myBookings,

      {
        params: filters,
      },
    );

    return response.data.data;
  },

  // ============================================
  // GET MY BOOKING DETAILS
  // ============================================

  async getBookingById(
    bookingId: string,
  ): Promise<MyLiveSessionBooking> {
    const response = await apiClient.get<
      LiveSessionApiResponse<MyLiveSessionBooking>
    >(
      API_ROUTES.liveSessions.bookingById(bookingId),
    );

    return response.data.data;
  },

  // ============================================
  // CREATE LIVE SESSION CHECKOUT ORDER
  // ============================================

  async createCheckoutOrder(
    bookingId: string,

    payload: CreateLiveSessionCheckoutRequest,
  ): Promise<LiveSessionCheckoutOrder> {
    const response = await apiClient.post<
      LiveSessionApiResponse<LiveSessionCheckoutOrder>
    >(
      API_ROUTES.liveSessions.checkout(bookingId),

      payload,
    );

    return response.data.data;
  },

  // ============================================
  // VERIFY LIVE SESSION PAYMENT
  // ============================================

  async verifyPayment(
    bookingId: string,

    payload: VerifyLiveSessionPaymentRequest,
  ): Promise<VerifyLiveSessionPaymentResult> {
    const response = await apiClient.post<
      LiveSessionApiResponse<VerifyLiveSessionPaymentResult>
    >(
      API_ROUTES.liveSessions.verifyPayment(bookingId),

      payload,
    );

    return response.data.data;
  },

  // ============================================
  // RELEASE UNPAID RESERVATION
  // ============================================

  async cancelReservation(
    bookingId: string,

    reservationAttemptId: string,
  ): Promise<CancelLiveSessionReservationResult> {
    const response = await apiClient.delete<
      LiveSessionApiResponse<CancelLiveSessionReservationResult>
    >(
      API_ROUTES.liveSessions.cancelReservation(bookingId),

      {
        params: {
          reservationAttemptId,
        },
      },
    );

    return response.data.data;
  },

  // ============================================
  // CANCEL PAID BOOKING
  // ============================================

  async cancelBooking(
    bookingId: string,

    payload: CancelLiveSessionBookingRequest,
  ): Promise<CancelLiveSessionBookingResult> {
    const response = await apiClient.post<
      LiveSessionApiResponse<CancelLiveSessionBookingResult>
    >(
      API_ROUTES.liveSessions.cancelBooking(bookingId),

      payload,
    );

    return response.data.data;
  },

  // ============================================
  // GET CLASSROOM ACCESS
  // ============================================

  async getClassroomAccess(
    liveSessionId: string,
  ): Promise<LiveSessionClassroomAccess> {
    const response = await apiClient.get<
      LiveSessionApiResponse<LiveSessionClassroomAccess>
    >(
      API_ROUTES.liveSessions.classroomAccess(liveSessionId),
    );

    return response.data.data;
  },
};