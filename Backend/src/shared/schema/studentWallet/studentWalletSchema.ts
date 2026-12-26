import { z } from "zod";

import { StudentWalletTransactionType } from "../../enums/StudentWalletTransactionType";

// ============================================
// DATE TIME VALIDATION
// ============================================

const dateTimeSchema = z.iso
    .datetime({
        offset: true,
    })
    .transform((value) => new Date(value))
    .refine(
        (value) => Number.isFinite(value.getTime()),
        {
            message: "Invalid transaction date",
        },
    );

// ============================================
// STUDENT WALLET TRANSACTION QUERY
// ============================================

export const getStudentWalletTransactionsQuerySchema =
    z
        .object({
            page: z
                .string()
                .regex(
                    /^[1-9]\d*$/,
                    "Invalid page number",
                )
                .transform(Number)
                .pipe(
                    z.number().int().min(1).max(100000),
                )
                .default(1),

            limit: z
                .string()
                .regex(
                    /^[1-9]\d*$/,
                    "Invalid page limit",
                )
                .transform(Number)
                .pipe(
                    z.number().int().min(1).max(100),
                )
                .default(10),

            type: z
                .enum(StudentWalletTransactionType)
                .optional(),

            fromDate: dateTimeSchema.optional(),

            toDate: dateTimeSchema.optional(),
        })
        .strict()
        .refine(
            (query) =>
                query.fromDate === undefined ||
                query.toDate === undefined ||
                query.fromDate.getTime() <=
                query.toDate.getTime(),
            {
                message:
                    "Transaction start date cannot be after end date",

                path: ["fromDate"],
            },
        );

// ============================================
// EXTRACT VALIDATED QUERY TYPE
// ============================================

export type GetStudentWalletTransactionsQuery =
    z.infer<
        typeof getStudentWalletTransactionsQuerySchema
    >;

// ============================================
// TRANSACTION HISTORY REQUEST SCHEMA
// ============================================

export const getStudentWalletTransactionsSchema =
    z.object({
        query:
            getStudentWalletTransactionsQuerySchema,
    });