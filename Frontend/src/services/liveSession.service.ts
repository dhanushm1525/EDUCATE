import { apiClient } from "./apiClient";

import { API_ROUTES } from "../constants/apiRoutes";

import type {
    LiveSessionApiResponse,
} from "../types/liveSession";

import type {
    PublicLiveSession,
    PublicLiveSessionFilters,
    PublicLiveSessionListResult,
    LiveSessionReservation,
    LiveSessionBooking,
    MyLiveSessionBookingFilters,
    MyLiveSessionBookingsResult,
    CreateLiveSessionCheckoutRequest,
    LiveSessionCheckoutOrder,
    VerifyLiveSessionPaymentRequest,
    VerifyLiveSessionPaymentResult,
    CancelLiveSessionReservationResult,
    CancelLiveSessionBookingRequest,
    CancelLiveSessionBookingResult,
    LiveSessionClassroomAccess,
} from "../types/learnerLiveSession";

export const liveSessionService = {
    // ============================================
    // DISCOVER PUBLISHED LIVE SESSIONS
    // ============================================

    getPublished: async (
        filters: PublicLiveSessionFilters = {},
    ): Promise<PublicLiveSessionListResult> => {
        const response = await apiClient.get<
            LiveSessionApiResponse<
                PublicLiveSessionListResult
            >
        >(
            API_ROUTES.liveSessions.base,

            {
                params: filters,
            },
        );

        return response.data.data;
    },

    // ============================================
    // GET PUBLISHED LIVE SESSION DETAILS
    // ============================================

    getPublishedById: async (
        liveSessionId: string,
    ): Promise<PublicLiveSession> => {
        const response = await apiClient.get<
            LiveSessionApiResponse<
                PublicLiveSession
            >
        >(
            API_ROUTES.liveSessions.byId(
                liveSessionId,
            ),
        );

        return response.data.data;
    },

    // ============================================
    // RESERVE A LIVE SESSION SEAT
    // ============================================

    reserve: async (
        liveSessionId: string,
    ): Promise<LiveSessionReservation> => {
        const response = await apiClient.post<
            LiveSessionApiResponse<
                LiveSessionReservation
            >
        >(
            API_ROUTES.liveSessions.reserve(
                liveSessionId,
            ),
        );

        return response.data.data;
    },

    // ============================================
    // GET MY LIVE SESSION BOOKINGS
    // ============================================

    getMyBookings: async (
        filters: MyLiveSessionBookingFilters = {},
    ): Promise<MyLiveSessionBookingsResult> => {
        const response = await apiClient.get<
            LiveSessionApiResponse<
                MyLiveSessionBookingsResult
            >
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

    getBookingById: async (
        bookingId: string,
    ): Promise<LiveSessionBooking> => {
        const response = await apiClient.get<
            LiveSessionApiResponse<
                LiveSessionBooking
            >
        >(
            API_ROUTES.liveSessions.bookingById(
                bookingId,
            ),
        );

        return response.data.data;
    },

    // ============================================
    // CREATE LIVE SESSION CHECKOUT ORDER
    // ============================================

    createCheckoutOrder: async (
        bookingId: string,

        payload: CreateLiveSessionCheckoutRequest,
    ): Promise<LiveSessionCheckoutOrder> => {
        const response = await apiClient.post<
            LiveSessionApiResponse<
                LiveSessionCheckoutOrder
            >
        >(
            API_ROUTES.liveSessions.checkout(
                bookingId,
            ),

            payload,
        );

        return response.data.data;
    },

    // ============================================
    // VERIFY LIVE SESSION PAYMENT
    // ============================================

    verifyPayment: async (
        bookingId: string,

        payload: VerifyLiveSessionPaymentRequest,
    ): Promise<VerifyLiveSessionPaymentResult> => {
        const response = await apiClient.post<
            LiveSessionApiResponse<
                VerifyLiveSessionPaymentResult
            >
        >(
            API_ROUTES.liveSessions.verifyPayment(
                bookingId,
            ),

            payload,
        );

        return response.data.data;
    },

    // ============================================
    // CANCEL UNPAID RESERVATION
    // ============================================

    cancelReservation: async (
        bookingId: string,

        reservationAttemptId: string,
    ): Promise<CancelLiveSessionReservationResult> => {
        const response = await apiClient.delete<
            LiveSessionApiResponse<
                CancelLiveSessionReservationResult
            >
        >(
            API_ROUTES.liveSessions.cancelReservation(
                bookingId,
            ),

            {
                params: {
                    reservationAttemptId,
                },
            },
        );

        return response.data.data;
    },

    // ============================================
    // CANCEL PAID LIVE SESSION BOOKING
    // ============================================

    cancelBooking: async (
        bookingId: string,

        payload: CancelLiveSessionBookingRequest,
    ): Promise<CancelLiveSessionBookingResult> => {
        const response = await apiClient.post<
            LiveSessionApiResponse<
                CancelLiveSessionBookingResult
            >
        >(
            API_ROUTES.liveSessions.cancelBooking(
                bookingId,
            ),

            payload,
        );

        return response.data.data;
    },

    // ============================================
    // AUTHORIZE CLASSROOM ACCESS
    // ============================================

    getClassroomAccess: async (
        liveSessionId: string,
    ): Promise<LiveSessionClassroomAccess> => {
        const response = await apiClient.get<
            LiveSessionApiResponse<
                LiveSessionClassroomAccess
            >
        >(
            API_ROUTES.liveSessions.classroomAccess(
                liveSessionId,
            ),
        );

        return response.data.data;
    },
};