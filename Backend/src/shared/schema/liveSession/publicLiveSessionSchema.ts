import { z } from "zod";

const mongoIdSchema = z.string().regex(
    /^[a-fA-F0-9]{24}$/,
    "Invalid ID",
);

const dateTimeSchema = z.iso.datetime({
    offset: true,
});

const nonNegativeIntegerQuerySchema = z
    .string()
    .regex(
        /^\d+$/,
        "Must be a non-negative integer",
    )
    .transform(Number)
    .pipe(
        z.number()
            .int()
            .min(0)
            .max(Number.MAX_SAFE_INTEGER),
    );

const pageSchema =
    nonNegativeIntegerQuerySchema.pipe(
        z.number().min(1),
    );

const limitSchema =
    nonNegativeIntegerQuerySchema.pipe(
        z.number().min(1).max(50),
    );

const booleanQuerySchema = z
    .enum(["true", "false"])
    .transform(
        (value) => value === "true",
    );

export const publicLiveSessionQuerySchema =
    z.strictObject({

        page: pageSchema
            .optional()
            .default(1),

        limit: limitSchema
            .optional()
            .default(10),

        search: z.string()
            .trim()
            .max(150)
            .optional(),

        categoryId:
            mongoIdSchema.optional(),

        language: z.string()
            .trim()
            .min(2)
            .max(50)
            .optional(),

        minPrice:
            nonNegativeIntegerQuerySchema
                .optional(),

        maxPrice:
            nonNegativeIntegerQuerySchema
                .optional(),

        scheduledFrom:
            dateTimeSchema.optional(),

        scheduledTo:
            dateTimeSchema.optional(),

        availableSeatsOnly:
            booleanQuerySchema
                .optional()
                .default(false),

        sortBy: z.enum([
            "upcoming",
            "price_asc",
            "price_desc",
        ])
            .optional()
            .default("upcoming"),

    }).superRefine((query, context) => {

        if (
            query.minPrice !== undefined &&
            query.maxPrice !== undefined &&
            query.minPrice > query.maxPrice
        ) {

            context.addIssue({
                code: "custom",

                path: ["maxPrice"],

                message:
                    "Maximum price cannot be less than minimum price",
            });
        }

        if (
            query.scheduledFrom &&
            query.scheduledTo &&
            new Date(query.scheduledFrom).getTime() >
            new Date(query.scheduledTo).getTime()
        ) {

            context.addIssue({
                code: "custom",

                path: ["scheduledTo"],

                message:
                    "Scheduled to date cannot precede scheduled from date",
            });
        }

    });

export const publicLiveSessionParamsSchema =
    z.strictObject({

        liveSessionId: mongoIdSchema,

    });

export const getPublishedLiveSessionsSchema =
    z.object({

        query: publicLiveSessionQuerySchema,

    });

export const getPublishedLiveSessionByIdSchema =
    z.object({

        params: publicLiveSessionParamsSchema,

    });