import { z } from "zod";

import { mongoIdSchema } from "../common/mongoIdSchema";

// ============================================
// DATE TIME VALIDATION
// ============================================

const dateTimeSchema = z.iso.datetime({
    offset: true,
});

// ============================================
// REUSABLE PAGINATION SCHEMA
// ============================================

const paginationSchema = z.object({
    page: z
        .string()
        .regex(/^[1-9]\d*$/, "Invalid page")
        .transform(Number)
        .pipe(
            z.number().int().min(1).max(100000),
        )
        .default(1),

    limit: z
        .string()
        .regex(/^[1-9]\d*$/, "Invalid limit")
        .transform(Number)
        .pipe(
            z.number().int().min(1).max(50),
        )
        .default(10),
});

// ============================================
// ADMIN SETTLEMENT REVIEW LIST QUERY
// ============================================

export const getAdminLiveSessionSettlementReviewsQuerySchema =
    paginationSchema
        .extend({
            search: z
                .string()
                .trim()
                .max(150)
                .optional(),

            teacherId: mongoIdSchema.optional(),

            categoryId: mongoIdSchema.optional(),

            scheduledFrom: dateTimeSchema.optional(),

            scheduledTo: dateTimeSchema.optional(),
        })
        .strict()
        .refine(
            (query) =>
                query.scheduledFrom === undefined ||
                query.scheduledTo === undefined ||
                new Date(query.scheduledFrom).getTime() <=
                new Date(query.scheduledTo).getTime(),

            {
                message:
                    "Scheduled from date cannot exceed scheduled to date",

                path: ["scheduledFrom"],
            },
        );

// ============================================
// ADMIN SETTLEMENT REVIEW SESSION ID
// ============================================

export const adminLiveSessionSettlementParamsSchema =
    z
        .object({
            liveSessionId: mongoIdSchema,
        })
        .strict();

// ============================================
// ADMIN SETTLEMENT REVIEW DETAILS QUERY
// ============================================

export const getAdminLiveSessionSettlementReviewDetailsQuerySchema =
    paginationSchema.strict();

// ============================================
// ADMIN SETTLEMENT REVIEW LIST REQUEST
// ============================================

export const getAdminLiveSessionSettlementReviewsSchema =
    z.object({
        query:
            getAdminLiveSessionSettlementReviewsQuerySchema,
    });

// ============================================
// ADMIN SETTLEMENT REVIEW DETAILS REQUEST
// ============================================

export const getAdminLiveSessionSettlementReviewDetailsSchema =
    z.object({
        params:
            adminLiveSessionSettlementParamsSchema,

        query:
            getAdminLiveSessionSettlementReviewDetailsQuerySchema,
    });

// ============================================
// ADMIN SETTLEMENT APPROVAL BODY
// ============================================

export const approveAdminLiveSessionSettlementBodySchema =
    z
        .object({
            reason: z
                .string()
                .trim()
                .min(
                    1,
                    "Settlement approval reason is required",
                )
                .max(
                    1000,
                    "Approval reason cannot exceed 1000 characters",
                ),

            expectedUpdatedAt: dateTimeSchema,
        })
        .strict();

// ============================================
// ADMIN SETTLEMENT APPROVAL REQUEST
// ============================================

export const approveAdminLiveSessionSettlementSchema =
    z.object({
        params:
            adminLiveSessionSettlementParamsSchema,

        body:
            approveAdminLiveSessionSettlementBodySchema,
    });

// ============================================
// ADMIN SETTLEMENT REJECTION BODY
// ============================================

export const rejectAdminLiveSessionSettlementBodySchema =
    z
        .object({
            reason: z
                .string()
                .trim()
                .min(
                    1,
                    "Rejection reason is required",
                )
                .max(
                    500,
                    "Rejection reason cannot exceed 500 characters",
                ),

            expectedUpdatedAt:
                dateTimeSchema,
        })
        .strict();

// ============================================
// ADMIN SETTLEMENT REJECTION REQUEST
// ============================================

export const rejectAdminLiveSessionSettlementSchema =
    z.object({
        params:
            adminLiveSessionSettlementParamsSchema,

        body:
            rejectAdminLiveSessionSettlementBodySchema,
    });