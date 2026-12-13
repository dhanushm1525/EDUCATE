import { z } from "zod";

import { LiveSessionBookingStatus } from "../../enums/LiveSessionBookingStatus";

const mongoIdSchema = z
    .string()
    .regex(
        /^[a-fA-F0-9]{24}$/,
        "Invalid MongoDB ID",
    );

const positiveIntegerQuerySchema = z
    .string()
    .regex(
        /^[1-9]\d*$/,
        "Expected a positive integer",
    )
    .transform(Number);

export const reserveLiveSessionParamsSchema =
    z.strictObject({

        liveSessionId: mongoIdSchema,
    });

export const liveSessionBookingIdParamsSchema =
    z.strictObject({

        bookingId: mongoIdSchema,
    });

export const getMyLiveSessionBookingsQuerySchema =
    z.strictObject({

        page: positiveIntegerQuerySchema
            .pipe(
                z.number()
                    .int()
                    .min(1)
                    .max(100_000),
            )
            .optional()
            .default(1),

        limit: positiveIntegerQuerySchema
            .pipe(
                z.number()
                    .int()
                    .min(1)
                    .max(50),
            )
            .optional()
            .default(10),

        status: z
            .enum(LiveSessionBookingStatus)
            .optional(),
    });

export const reserveLiveSessionSchema =
    z.object({

        params:
            reserveLiveSessionParamsSchema,

        body:
            z.strictObject({}).optional(),
    });

export const getMyLiveSessionBookingsSchema =
    z.object({

        query:
            getMyLiveSessionBookingsQuerySchema,
    });

export const getMyLiveSessionBookingDetailsSchema =
    z.object({

        params:
            liveSessionBookingIdParamsSchema,
    });


export const cancelLiveSessionReservationQuerySchema =
    z.strictObject({

        reservationAttemptId:
            z.uuidv4().transform(
                (value) => value.toLowerCase(),
            ),
    });

export const cancelLiveSessionReservationSchema =
    z.object({

        params:
            liveSessionBookingIdParamsSchema,

        query:
            cancelLiveSessionReservationQuerySchema,

        body:
            z.strictObject({}).optional(),
    });

export const createLiveSessionCheckoutBodySchema =
    z.strictObject({

        reservationAttemptId:
            z.uuidv4().transform(
                (value) => value.toLowerCase(),
            ),
    });

export const createLiveSessionCheckoutSchema =
    z.object({

        params:
            liveSessionBookingIdParamsSchema,

        body:
            createLiveSessionCheckoutBodySchema,
    });

export const verifyLiveSessionPaymentBodySchema =
    z.strictObject({

        razorpayOrderId:
            z.string()
                .max(100)
                .regex(
                    /^order_[a-zA-Z0-9]+$/,
                    "Invalid Razorpay order ID",
                ),

        razorpayPaymentId:
            z.string()
                .max(100)
                .regex(
                    /^pay_[a-zA-Z0-9]+$/,
                    "Invalid Razorpay payment ID",
                ),

        razorpaySignature:
            z.string()
                .regex(
                    /^[a-fA-F0-9]{64}$/,
                    "Invalid Razorpay signature",
                ),
    });

export const verifyLiveSessionPaymentSchema =
    z.object({

        params:
            liveSessionBookingIdParamsSchema,

        body:
            verifyLiveSessionPaymentBodySchema,
    });

// ============================================
// CANCEL PAID LIVE SESSION BOOKING
// ============================================

export const cancelLiveSessionBookingBodySchema =
    z.strictObject({

        reservationAttemptId:
            z.uuidv4().transform(
                (value) => value.toLowerCase(),
            ),

        reason:
            z.string()
                .trim()
                .min(
                    1,
                    "Cancellation reason is required",
                )
                .max(
                    500,
                    "Cancellation reason cannot exceed 500 characters",
                ),
    });

export const cancelLiveSessionBookingSchema =
    z.object({

        params:
            liveSessionBookingIdParamsSchema,

        body:
            cancelLiveSessionBookingBodySchema,
    });