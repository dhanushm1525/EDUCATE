import { z } from "zod";

import { mongoIdSchema } from "../common/mongoIdSchema";

import { couponCodeSchema } from "../common/couponCodeSchema";

// ============================================
// WALLET COURSE PURCHASE PARAMS
// ============================================

export const walletCoursePurchaseParamsSchema = z
  .object({
    courseId: mongoIdSchema,
  })
  .strict();

// ============================================
// WALLET COURSE PURCHASE BODY
// ============================================

export const walletCoursePurchaseBodySchema = z
  .object({
    // ============================================
    // UNIQUE PURCHASE REQUEST ID
    // ============================================

    requestId: z
      .string()
      .trim()
      .regex(
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,

        "Invalid wallet purchase request ID",
      )
      .transform(
        (value) => value.toLowerCase(),
      ),

    // ============================================
    // EXPECTED PURCHASE AMOUNT IN PAISE
    // ============================================

    expectedAmount: z
      .number()
      .int("Payment amount must be an integer")
      .min(100, "The minimum payable amount is ₹1")
      .max(
        Number.MAX_SAFE_INTEGER,

        "Payment amount exceeds supported limits",
      ),

    // ============================================
    // OPTIONAL COUPON CODE
    // ============================================

    couponCode:
      couponCodeSchema.optional(),
  })
  .strict();

// ============================================
// COMPLETE WALLET PURCHASE REQUEST SCHEMA
// ============================================

export const walletCoursePurchaseSchema =
  z.object({
    params:
      walletCoursePurchaseParamsSchema,

    body:
      walletCoursePurchaseBodySchema,
  });

// ============================================
// WALLET PURCHASE BODY TYPE
// ============================================

export type WalletCoursePurchaseBody =
  z.infer<typeof walletCoursePurchaseBodySchema>;