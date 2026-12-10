import { z } from "zod";

import { RevenueSourceType } from "../../enums/RevenueSourceType";
import { EarningStatus } from "../../enums/EarningStatus";
import { WalletTransactionType } from "../../enums/WalletTransactionType";
import { PayoutStatus } from "../../enums/PayoutStatus";

import { mongoIdSchema } from "../common/mongoIdSchema";

// ============================================
// COMMON PAGINATION
// ============================================

const financePaginationFields = {
    page: z.coerce
        .number()
        .int()
        .min(1)
        .max(Number.MAX_SAFE_INTEGER)
        .default(1),

    limit: z.coerce
        .number()
        .int()
        .min(1)
        .max(50)
        .default(10),
};

// ============================================
// TEACHER EARNINGS
// ============================================

export const teacherEarningsQuerySchema = z.object({
    ...financePaginationFields,

    sourceType: z.nativeEnum(
        RevenueSourceType,
    ).optional(),

    status: z.nativeEnum(
        EarningStatus,
    ).optional(),
}).strict();

// ============================================
// ADMIN EARNINGS
// ============================================

export const adminEarningsQuerySchema =
    teacherEarningsQuerySchema.extend({
        teacherId: mongoIdSchema.optional(),
    }).strict();

// ============================================
// WALLET TRANSACTIONS
// ============================================

export const walletTransactionsQuerySchema = z.object({
    ...financePaginationFields,

    type: z.nativeEnum(
        WalletTransactionType,
    ).optional(),
}).strict();

// ============================================
// TEACHER PAYOUT REQUESTS
// ============================================

export const teacherPayoutRequestsQuerySchema = z.object({
    ...financePaginationFields,

    status: z.nativeEnum(
        PayoutStatus,
    ).optional(),
}).strict();

// ============================================
// ADMIN PAYOUT REQUESTS
// ============================================

export const adminPayoutRequestsQuerySchema =
    teacherPayoutRequestsQuerySchema.extend({
        teacherId: mongoIdSchema.optional(),
    }).strict();