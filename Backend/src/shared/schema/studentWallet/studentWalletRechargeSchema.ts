import { z } from "zod";

import { mongoIdSchema } from "../common/mongoIdSchema";

import { StudentWalletRechargePolicy } from "../../../domain/policies/StudentWalletRechargePolicy";

// ============================================
// RECHARGE AMOUNT SCHEMA
// ============================================

const rechargeAmountSchema = z
  .number()
  .int("Recharge amount must be an integer in paise")
  .min(
    StudentWalletRechargePolicy.MIN_RECHARGE_AMOUNT,

    "Recharge amount is below the minimum limit",
  )
  .max(
    StudentWalletRechargePolicy.MAX_RECHARGE_AMOUNT,

    "Recharge amount exceeds the maximum limit",
  );

// ============================================
// RECHARGE REQUEST ID SCHEMA
// ============================================

const rechargeRequestIdSchema = z
  .string()
  .regex(
    /^[a-f\d]{8}-[a-f\d]{4}-4[a-f\d]{3}-[89ab][a-f\d]{3}-[a-f\d]{12}$/i,

    "Invalid recharge request ID",
  )
  .transform((value) => value.toLowerCase());

// ============================================
// RAZORPAY ORDER ID SCHEMA
// ============================================

const razorpayOrderIdSchema = z
  .string()
  .max(200)
  .regex(
    /^order_[a-zA-Z0-9]+$/,

    "Invalid Razorpay order ID",
  );

// ============================================
// RAZORPAY PAYMENT ID SCHEMA
// ============================================

const razorpayPaymentIdSchema = z
  .string()
  .max(200)
  .regex(
    /^pay_[a-zA-Z0-9]+$/,

    "Invalid Razorpay payment ID",
  );

// ============================================
// RAZORPAY PAYMENT SIGNATURE SCHEMA
// ============================================

const razorpaySignatureSchema = z
  .string()
  .regex(
    /^[a-f\d]{64}$/i,

    "Invalid Razorpay payment signature",
  );

// ============================================
// CREATE RECHARGE ORDER BODY
// ============================================

export const createStudentWalletRechargeOrderBodySchema =
  z.strictObject({
    amount: rechargeAmountSchema,

    requestId: rechargeRequestIdSchema,
  });

// ============================================
// VERIFY RECHARGE PAYMENT BODY
// ============================================

export const verifyStudentWalletRechargeBodySchema =
  z.strictObject({
    rechargeId: mongoIdSchema,

    razorpayOrderId: razorpayOrderIdSchema,

    razorpayPaymentId: razorpayPaymentIdSchema,

    razorpaySignature: razorpaySignatureSchema,
  });

// ============================================
// CREATE RECHARGE ORDER REQUEST
// ============================================

export const createStudentWalletRechargeOrderSchema =
  z.object({
    body: createStudentWalletRechargeOrderBodySchema,
  });

// ============================================
// VERIFY RECHARGE PAYMENT REQUEST
// ============================================

export const verifyStudentWalletRechargeSchema =
  z.object({
    body: verifyStudentWalletRechargeBodySchema,
  });

// ============================================
// VALIDATED REQUEST TYPES
// ============================================

export type CreateStudentWalletRechargeOrderBody =
  z.infer<
    typeof createStudentWalletRechargeOrderBodySchema
  >;

export type VerifyStudentWalletRechargeBody =
  z.infer<
    typeof verifyStudentWalletRechargeBodySchema
  >;