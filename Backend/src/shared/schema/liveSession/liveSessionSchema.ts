import { z } from "zod";

import { mongoIdSchema } from "../common/mongoIdSchema";

import { LiveSessionStatus } from "../../enums/LiveSessionStatus";

import { LiveSessionCompletionStatus } from "../../enums/LiveSessionCompletionStatus";

import { LiveSessionPolicy } from "../../../domain/policies/LiveSessionPolicy";

// ============================================
// REUSABLE FIELD SCHEMAS
// ============================================

const dateTimeSchema = z.iso.datetime({
  offset: true,
});

const positiveIntegerSchema = z.number().int().positive().max(Number.MAX_SAFE_INTEGER);

const sessionPriceSchema = z
  .number()
  .int()
  .min(LiveSessionPolicy.MIN_PRICE, "Live session price must be at least 100 paise")
  .max(Number.MAX_SAFE_INTEGER);

const participantCapacitySchema = z
  .number()
  .int()
  .min(1)
  .max(LiveSessionPolicy.MAX_PARTICIPANTS, "A maximum of 25 learners is permitted");

const sessionTextListSchema = z.array(z.string().trim().min(1).max(500)).max(30);

// ============================================
// CREATE SESSION BODY
// ============================================

export const createLiveSessionBodySchema = z
  .object({
    categoryId: mongoIdSchema,

    title: z.string().trim().min(3).max(150),

    description: z.string().trim().min(10).max(5000),

    language: z.string().trim().min(2).max(50),

    objectives: sessionTextListSchema.optional(),

    requirements: sessionTextListSchema.optional(),

    price: sessionPriceSchema,

    scheduledStartAt: dateTimeSchema,

    durationMinutes: positiveIntegerSchema,

    maxParticipants: participantCapacitySchema,
  })
  .strict();

// ============================================
// UPDATE SESSION BODY
// ============================================

export const updateLiveSessionBodySchema = createLiveSessionBodySchema
  .partial()
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    message: "At least one live session field must be provided",
  });

// ============================================
// SESSION ID PARAMS
// ============================================

export const liveSessionIdParamsSchema = z
  .object({
    liveSessionId: mongoIdSchema,
  })
  .strict();

// ============================================
// PAGINATION
// ============================================

const paginationSchema = z.object({
  page: z
    .string()
    .regex(/^[1-9]\d*$/, "Invalid page")
    .transform(Number)
    .pipe(z.number().int().min(1).max(100000))
    .default(1),

  limit: z
    .string()
    .regex(/^[1-9]\d*$/, "Invalid limit")
    .transform(Number)
    .pipe(z.number().int().min(1).max(50))
    .default(10),
});

// ============================================
// TEACHER SESSION LIST QUERY
// ============================================

export const getTeacherLiveSessionsQuerySchema = paginationSchema
  .extend({
    search: z.string().trim().max(150).optional(),

    categoryId: mongoIdSchema.optional(),

    status: z.enum(LiveSessionStatus).optional(),

    completionStatus: z.enum(LiveSessionCompletionStatus).optional(),

    scheduledFrom: dateTimeSchema.optional(),

    scheduledTo: dateTimeSchema.optional(),
  })
  .strict()
  .refine(
    (query) =>
      query.scheduledFrom === undefined ||
      query.scheduledTo === undefined ||
      new Date(query.scheduledFrom).getTime() <= new Date(query.scheduledTo).getTime(),
    {
      message: "Scheduled from date cannot exceed scheduled to date",

      path: ["scheduledFrom"],
    },
  );

// ============================================
// COMBINED REQUEST SCHEMAS
// ============================================

export const createLiveSessionSchema = z.object({
  body: createLiveSessionBodySchema,
});

export const updateLiveSessionSchema = z.object({
  params: liveSessionIdParamsSchema,

  body: updateLiveSessionBodySchema,
});

export const publishLiveSessionSchema = z.object({
  params: liveSessionIdParamsSchema,

  body: z.object({}).strict().optional(),
});

export const getTeacherLiveSessionDetailsSchema = z.object({
  params: liveSessionIdParamsSchema,
});

export const getTeacherLiveSessionsSchema = z.object({
  query: getTeacherLiveSessionsQuerySchema,
});

// ============================================
// CANCEL LIVE SESSION
// ============================================

export const cancelLiveSessionBodySchema = z.strictObject({
  reason: z
    .string()
    .trim()
    .min(1, "Cancellation reason is required")
    .max(500, "Cancellation reason cannot exceed 500 characters"),
});

export const cancelLiveSessionSchema = z.object({
  params: liveSessionIdParamsSchema,

  body: cancelLiveSessionBodySchema,
});

// ============================================
// START LIVE SESSION
// ============================================

export const startLiveSessionSchema = z.object({
  params: liveSessionIdParamsSchema,

  body: z.strictObject({}).optional(),
});

// ============================================
// END LIVE SESSION
// ============================================

export const endLiveSessionSchema = z.object({
  params: liveSessionIdParamsSchema,

  body: z.strictObject({}).optional(),
});

// ============================================
// LIVE SESSION CLASSROOM ACCESS
// ============================================

export const getLiveSessionClassroomAccessSchema = z.object({
  params: liveSessionIdParamsSchema,

  query: z.strictObject({}),
});

// ============================================
// TEACHER LIVE SESSION ATTENDANCE
// ============================================

export const getTeacherLiveSessionAttendanceQuerySchema = paginationSchema.strict();

export const getTeacherLiveSessionAttendanceSchema = z.object({
  params: liveSessionIdParamsSchema,

  query: getTeacherLiveSessionAttendanceQuerySchema,
});


// ============================================
// REQUEST LIVE SESSION EARNINGS RELEASE
// ============================================

export const requestLiveSessionEarningsReleaseBodySchema =
  z.strictObject({
    reason: z
      .string()
      .trim()
      .min(
        10,
        "Reason must contain at least 10 characters",
      )
      .max(
        1000,
        "Reason cannot exceed 1000 characters",
      ),
  });

export const requestLiveSessionEarningsReleaseSchema =
  z.object({
    params: liveSessionIdParamsSchema,

    body: requestLiveSessionEarningsReleaseBodySchema,
  });