import { z } from "zod";

import { mongoIdSchema } from "../common/mongoIdSchema";

export const createPayoutRequestSchema =
    z.object({

        amount: z.number()
            .int()
            .min(1)
            .max(Number.MAX_SAFE_INTEGER),

        requestId: z.string()
            .regex(
                /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
                "Invalid payout request ID",
            ),

    }).strict();

export const payoutParamsSchema =
    z.object({

        payoutId: mongoIdSchema,

    }).strict();

export const approvePayoutSchema =
    z.object({}).strict();

export const rejectPayoutSchema =
    z.object({

        rejectionReason: z.string()
            .trim()
            .min(1, "Rejection reason is required")
            .max(500),

    }).strict();

export const settlePayoutSchema =
    z.object({

        settlementReference: z.string()
            .trim()
            .min(1, "Settlement reference is required")
            .max(200),

    }).strict();