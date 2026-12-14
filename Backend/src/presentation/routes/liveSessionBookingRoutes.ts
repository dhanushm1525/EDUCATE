import { Router } from "express";

import type { RouteDependencies } from "./routeDependencies";

import { roleMiddleware } from "../middlewares/roleMiddleware";

import { validate } from "../middlewares/validationMiddleware";

import { UserRole } from "../../shared/enums/UserRole";

import {
    reserveLiveSessionSchema,
    getMyLiveSessionBookingsSchema,
    getMyLiveSessionBookingDetailsSchema,
    cancelLiveSessionReservationSchema,
    createLiveSessionCheckoutSchema,
    verifyLiveSessionPaymentSchema,
    cancelLiveSessionBookingSchema,
} from "../../shared/schema/liveSession/liveSessionBookingSchema";
import { getLiveSessionClassroomAccessSchema } from "../../shared/schema/liveSession/liveSessionSchema";

export const createLiveSessionBookingRoutes = (
    dependencies: Pick<RouteDependencies, "authenticateUser" | "liveSessionBookings">,
) => {
    const router = Router();

    const { authenticateUser, liveSessionBookings } = dependencies;

    const authorizeLearner = roleMiddleware([UserRole.STUDENT, UserRole.TEACHER]);

    // ============================================
    // MY BOOKING HISTORY
    // ============================================

    router.get(
        "/my-bookings",

        authenticateUser,

        authorizeLearner,

        validate(getMyLiveSessionBookingsSchema),

        liveSessionBookings.getMine.handle.bind(liveSessionBookings.getMine),
    );

    // ============================================
    // MY BOOKING DETAILS
    // ============================================

    router.get(
        "/bookings/:bookingId",

        authenticateUser,

        authorizeLearner,

        validate(getMyLiveSessionBookingDetailsSchema),

        liveSessionBookings.getById.handle.bind(liveSessionBookings.getById),
    );

    // ============================================
    // CREATE CHECKOUT ORDER
    // ============================================

    router.post(
        "/bookings/:bookingId/checkout",

        authenticateUser,

        authorizeLearner,

        validate(createLiveSessionCheckoutSchema),

        liveSessionBookings.createCheckoutOrder.handle.bind(liveSessionBookings.createCheckoutOrder),
    );

    // ============================================
    // VERIFY LIVE SESSION PAYMENT
    // ============================================

    router.post(
        "/bookings/:bookingId/verify",

        authenticateUser,

        authorizeLearner,

        validate(verifyLiveSessionPaymentSchema),

        liveSessionBookings.verifyPayment.handle.bind(liveSessionBookings.verifyPayment),
    );

    // ============================================
    // CANCEL UNPAID RESERVATION
    // ============================================

    router.delete(
        "/bookings/:bookingId/reservation",

        authenticateUser,

        authorizeLearner,

        validate(cancelLiveSessionReservationSchema),

        liveSessionBookings.cancelReservation.handle.bind(liveSessionBookings.cancelReservation),
    );

    // ============================================
    // RESERVE LIVE SESSION
    // ============================================

    router.post(
        "/:liveSessionId/reserve",

        authenticateUser,

        authorizeLearner,

        validate(reserveLiveSessionSchema),

        liveSessionBookings.reserve.handle.bind(liveSessionBookings.reserve),
    );

    // ============================================
    // CANCEL PAID BOOKING
    // ============================================

    router.post(
        "/bookings/:bookingId/cancel",

        authenticateUser,

        authorizeLearner,

        validate(cancelLiveSessionBookingSchema),

        liveSessionBookings.cancelBooking.handle.bind(liveSessionBookings.cancelBooking),
    );

    // ============================================
    // AUTHORIZE CLASSROOM ACCESS
    // ============================================

    router.get(
        "/:liveSessionId/classroom-access",

        authenticateUser,

        authorizeLearner,

        validate(getLiveSessionClassroomAccessSchema),

        liveSessionBookings.getClassroomAccess.handle.bind(
            liveSessionBookings.getClassroomAccess,
        ),
    );

    return router;
};
