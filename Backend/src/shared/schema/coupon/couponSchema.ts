import { z } from "zod";

import { CouponDiscountType } from "../../enums/CouponDiscountType";
import { CouponRedemptionStatus } from "../../enums/CouponRedemptionStatus";
import { CouponVisibility } from "../../enums/CouponVisibility";
import { couponCodeSchema } from "../common/couponCodeSchema";

const objectIdSchema = z
    .string()
    .regex(/^[a-f\d]{24}$/i, "Invalid ID");

const positiveIntegerSchema = z
    .number()
    .int()
    .positive()
    .max(Number.MAX_SAFE_INTEGER);

const nonNegativeIntegerSchema = z
    .number()
    .int()
    .nonnegative()
    .max(Number.MAX_SAFE_INTEGER);

const dateSchema = z
    .string()
    .datetime({ offset: true })
    .transform((value) => new Date(value));

const applicableCourseIdsSchema = z
    .array(objectIdSchema)
    .max(100)
    .refine(
        (ids) =>
            new Set(
                ids.map((id) => id.toLowerCase()),
            ).size === ids.length,
        "Applicable courses cannot contain duplicates",
    );

const paginationSchema = z.object({
    page: z.coerce
        .number()
        .int()
        .min(1)
        .max(100000)
        .default(1),

    limit: z.coerce
        .number()
        .int()
        .min(1)
        .max(50)
        .default(10),
});

export const couponIdParamsSchema = z.object({
    couponId: objectIdSchema,
}).strict();

// Create coupon

export const createCouponBodySchema = z.object({
    code: couponCodeSchema,

    description: z
        .string()
        .trim()
        .max(500)
        .optional(),

    visibility: z
        .nativeEnum(CouponVisibility)
        .optional(),

    discountType: z.nativeEnum(CouponDiscountType),

    discountValue: positiveIntegerSchema,

    minPurchaseAmount:
        nonNegativeIntegerSchema.optional(),

    maxDiscountAmount:
        positiveIntegerSchema.optional(),

    usageLimit: positiveIntegerSchema.optional(),

    perUserLimit: positiveIntegerSchema.optional(),

    applicableCourseIds:
        applicableCourseIdsSchema.optional(),

    startsAt: dateSchema,

    expiresAt: dateSchema,

    isActive: z.boolean().optional(),
}).strict();

// Update coupon

export const updateCouponBodySchema = z.object({
    description: z
        .string()
        .trim()
        .max(500)
        .optional(),

    visibility: z
        .nativeEnum(CouponVisibility)
        .optional(),

    discountType: z
        .nativeEnum(CouponDiscountType)
        .optional(),

    discountValue: positiveIntegerSchema.optional(),

    minPurchaseAmount:
        nonNegativeIntegerSchema.optional(),

    maxDiscountAmount:
        positiveIntegerSchema.nullable().optional(),

    usageLimit:
        positiveIntegerSchema.nullable().optional(),

    perUserLimit: positiveIntegerSchema.optional(),

    applicableCourseIds:
        applicableCourseIdsSchema.optional(),

    startsAt: dateSchema.optional(),

    expiresAt: dateSchema.optional(),
})
    .strict()
    .refine(
        (data) => Object.keys(data).length > 0,
        "At least one coupon field must be provided",
    );

// Coupon status

export const updateCouponStatusBodySchema = z.object({
    isActive: z.boolean(),
}).strict();

// Coupon listing

export const couponListQuerySchema = paginationSchema
    .extend({
        search: z
            .string()
            .trim()
            .max(100)
            .optional(),

        isActive: z
            .enum(["true", "false"])
            .transform((value) => value === "true")
            .optional(),

        discountType: z
            .nativeEnum(CouponDiscountType)
            .optional(),
    })
    .strict();

// Coupon redemption listing

export const couponRedemptionListQuerySchema =
    paginationSchema
        .extend({
            userId: objectIdSchema.optional(),

            status: z
                .nativeEnum(CouponRedemptionStatus)
                .optional(),
        })
        .strict();

// Combined request schemas

export const createCouponSchema = z.object({
    body: createCouponBodySchema,
});

export const getCouponsSchema = z.object({
    query: couponListQuerySchema,
});

export const getCouponDetailsSchema = z.object({
    params: couponIdParamsSchema,
});

export const updateCouponSchema = z.object({
    params: couponIdParamsSchema,
    body: updateCouponBodySchema,
});

export const updateCouponStatusSchema = z.object({
    params: couponIdParamsSchema,
    body: updateCouponStatusBodySchema,
});

export const getCouponRedemptionsSchema = z.object({
    params: couponIdParamsSchema,
    query: couponRedemptionListQuerySchema,
});

// Learner coupon validation

export const validateCouponBodySchema = z.object({
    courseId: objectIdSchema,
    couponCode: couponCodeSchema,
}).strict();

export const validateCouponSchema = z.object({
    body: validateCouponBodySchema,
});

// Available coupon discovery

export const availableCouponParamsSchema = z.object({
    courseId: objectIdSchema,
}).strict();

export const getAvailableCouponsSchema = z.object({
    params: availableCouponParamsSchema,
});