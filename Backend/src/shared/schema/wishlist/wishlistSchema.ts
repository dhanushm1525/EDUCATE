import { z } from "zod";

export const wishlistParamsSchema = z.object({
    courseId: z.string().regex(
        /^[a-fA-F0-9]{24}$/,
        "Invalid course ID",
    ),
});

export const wishlistRequestSchema = z.object({
    params: wishlistParamsSchema,
});