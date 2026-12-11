import { Router } from "express";

import type { RouteDependencies } from "./routeDependencies";

import { roleMiddleware } from "../middlewares/roleMiddleware";

import { validate } from "../middlewares/validationMiddleware";

import { UserRole } from "../../shared/enums/UserRole";

import {
    reserveLiveSessionSchema,
    getMyLiveSessionBookingsSchema,
    getMyLiveSessionBookingDetailsSchema,
} from "../../shared/schema/liveSession/liveSessionBookingSchema";

export const createLiveSessionBookingRoutes = (

    dependencies: Pick<
        RouteDependencies,
        "authenticateUser" | "liveSessionBookings"
    >,

) => {

    const router = Router();

    const {
        authenticateUser,
        liveSessionBookings,
    } = dependencies;

    const authorizeLearner =
        roleMiddleware([
            UserRole.STUDENT,
            UserRole.TEACHER,
        ]);

    // ============================================
    // MY BOOKING HISTORY
    // ============================================

    router.get(
        "/my-bookings",

        authenticateUser,

        authorizeLearner,

        validate(
            getMyLiveSessionBookingsSchema,
        ),

        liveSessionBookings.getMine.handle.bind(
            liveSessionBookings.getMine,
        ),
    );

    // ============================================
    // MY BOOKING DETAILS
    // ============================================

    router.get(
        "/bookings/:bookingId",

        authenticateUser,

        authorizeLearner,

        validate(
            getMyLiveSessionBookingDetailsSchema,
        ),

        liveSessionBookings.getById.handle.bind(
            liveSessionBookings.getById,
        ),
    );

    // ============================================
    // RESERVE LIVE SESSION
    // ============================================

    router.post(
        "/:liveSessionId/reserve",

        authenticateUser,

        authorizeLearner,

        validate(
            reserveLiveSessionSchema,
        ),

        liveSessionBookings.reserve.handle.bind(
            liveSessionBookings.reserve,
        ),
    );

    return router;
};