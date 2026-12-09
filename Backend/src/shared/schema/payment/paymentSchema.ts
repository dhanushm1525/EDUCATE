import { z } from "zod";

import { mongoIdSchema } from "../common/mongoIdSchema";

import { couponCodeSchema } from "../common/couponCodeSchema";

// ============================================
// CREATE PAYMENT ORDER
// ============================================

export const createPaymentOrderParamsSchema = z.object({

    courseId: mongoIdSchema,

}).strict();

export const createPaymentOrderBodySchema = z.object({

    couponCode: couponCodeSchema.optional(),

}).strict().default({});

export const createPaymentOrderSchema = z.object({

    params: createPaymentOrderParamsSchema,

    body: createPaymentOrderBodySchema,

});

// ============================================
// VERIFY PAYMENT
// ============================================

export const verifyPaymentBodySchema = z.object({

    razorpayOrderId: z
        .string()
        .regex(
            /^order_[a-zA-Z0-9]+$/,
            "Invalid Razorpay order ID",
        )
        .max(100),

    razorpayPaymentId: z
        .string()
        .regex(
            /^pay_[a-zA-Z0-9]+$/,
            "Invalid Razorpay payment ID",
        )
        .max(100),

    razorpaySignature: z
        .string()
        .regex(
            /^[a-fA-F0-9]{64}$/,
            "Invalid Razorpay payment signature",
        ),

}).strict();

export const verifyPaymentSchema = z.object({

    body: verifyPaymentBodySchema,

});