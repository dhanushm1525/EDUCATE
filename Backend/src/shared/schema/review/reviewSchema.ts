import { z } from "zod";

const objectIdSchema = z.string().regex(
    /^[a-f\d]{24}$/i,
    "Invalid ID",
);

const ratingSchema = z.number()
    .int()
    .min(1)
    .max(5);

const commentSchema = z.string()
    .trim()
    .max(1000)
    .optional();

export const courseReviewParamsSchema = z.object({
    courseId: objectIdSchema,
});

export const reviewParamsSchema = z.object({
    reviewId: objectIdSchema,
});

export const createReviewSchema = z.object({
    rating: ratingSchema,
    comment: commentSchema,
}).strict();

export const updateReviewSchema = z.object({
    rating: ratingSchema.optional(),
    comment: commentSchema,
}).strict().refine(
    (data) =>
        data.rating !== undefined ||
        data.comment !== undefined,
    {
        message: "At least one field must be provided",
    },
);

export const reviewPaginationSchema = z.object({
    page: z.coerce.number()
        .int()
        .min(1)
        .max(Number.MAX_SAFE_INTEGER)
        .default(1),

    limit: z.coerce.number()
        .int()
        .min(1)
        .max(50)
        .default(10),
}).refine(
    ({ page, limit }) =>
        Number.isSafeInteger((page - 1) * limit),
    {
        message: "Invalid pagination offset",
    },
);

export const createReviewRequestSchema = z.object({
    params: courseReviewParamsSchema,
    body: createReviewSchema,
});

export const updateReviewRequestSchema = z.object({
    params: reviewParamsSchema,
    body: updateReviewSchema,
});

export const deleteReviewRequestSchema = z.object({
    params: reviewParamsSchema,
});

export const getCourseReviewsRequestSchema = z.object({
    params: courseReviewParamsSchema,
    query: reviewPaginationSchema,
});

export const getMyCourseReviewRequestSchema = z.object({
    params: courseReviewParamsSchema,
});

export const getAllReviewsRequestSchema = z.object({
    query: reviewPaginationSchema,
});