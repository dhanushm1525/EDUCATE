import { z } from "zod";

import { RefundStatus } from "../../enums/RefundStatus";

const mongoIdSchema = z.string().regex(/^[a-fA-F0-9]{24}$/, "Invalid MongoDB ID");

const positiveIntegerQuerySchema = z
  .string()
  .regex(/^[1-9]\d*$/, "Expected a positive integer")
  .transform(Number);

// ============================================
// REFUND HISTORY
// ============================================

export const getMyRefundsQuerySchema = z.strictObject({
  page: positiveIntegerQuerySchema.pipe(z.number().int().min(1).max(100_000)).optional().default(1),

  limit: positiveIntegerQuerySchema.pipe(z.number().int().min(1).max(50)).optional().default(10),

  status: z.enum(RefundStatus).optional(),
});

export const getMyRefundsSchema = z.object({
  query: getMyRefundsQuerySchema,
});

// ============================================
// REFUND REFRESH
// ============================================

export const refundIdParamsSchema = z.strictObject({
  refundId: mongoIdSchema,
});

export const refreshLiveSessionRefundSchema = z.object({
  params: refundIdParamsSchema,

  body: z.strictObject({}).optional(),
});
