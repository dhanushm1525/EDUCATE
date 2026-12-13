import { z } from "zod";

export const razorpayRefundResponseSchema =
    z.object({

        id:
            z.string().regex(
                /^rfnd_[a-zA-Z0-9]+$/,
            ),

        payment_id:
            z.string().regex(
                /^pay_[a-zA-Z0-9]+$/,
            ),

        amount:
            z.number()
                .int()
                .positive()
                .max(Number.MAX_SAFE_INTEGER),

        currency:
            z.literal("INR"),

        receipt:
            z.string().nullable(),

        status:
            z.enum([
                "pending",
                "processed",
                "failed",
            ]),
    });