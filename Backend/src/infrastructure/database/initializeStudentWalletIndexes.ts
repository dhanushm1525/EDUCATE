import { StudentWalletModel } from "./models/StudentWalletModel";

import { StudentWalletTransactionModel } from "./models/StudentWalletTransactionModel";

import { StudentWalletRechargeModel } from "./models/StudentWalletRechargeModel";

import { logger } from "../services/logger";

// ============================================
// DATABASE INDEX INTERFACE
// ============================================

interface DatabaseIndex {
    key: Record<string, unknown>;

    unique?: boolean;

    sparse?: boolean;

    partialFilterExpression?: unknown;
}

// ============================================
// REQUIRED UNIQUE INDEX INTERFACE
// ============================================

interface RequiredUniqueIndex {
    key: Record<string, number>;

    partialFilterExpression?: Record<string, unknown>;
}

// ============================================
// NORMALIZE INDEX FILTER VALUES
// ============================================

function normalizeValue(value: unknown): unknown {
    if (Array.isArray(value)) {
        return value.map(normalizeValue);
    }

    if (value !== null && typeof value === "object") {
        return Object.fromEntries(
            Object.entries(value)
                .sort(([first], [second]) =>
                    first.localeCompare(second),
                )
                .map(([key, entryValue]) => {
                    if (key === "$type") {
                        if (entryValue === 2) {
                            return [key, "string"];
                        }

                        if (entryValue === 7) {
                            return [key, "objectId"];
                        }
                    }

                    return [
                        key,
                        normalizeValue(entryValue),
                    ];
                }),
        );
    }

    return value;
}

// ============================================
// VERIFY REQUIRED UNIQUE INDEX
// ============================================

function verifyUniqueIndex(
    collectionName: string,

    indexes: DatabaseIndex[],

    required: RequiredUniqueIndex,
): void {
    const matchingIndex = indexes.find((index) => {
        const sameKey =
            JSON.stringify(
                Object.entries(index.key),
            ) ===
            JSON.stringify(
                Object.entries(required.key),
            );

        const samePartialFilter =
            JSON.stringify(
                normalizeValue(
                    index.partialFilterExpression,
                ),
            ) ===
            JSON.stringify(
                normalizeValue(
                    required.partialFilterExpression,
                ),
            );

        return (
            sameKey &&
            index.unique === true &&
            index.sparse !== true &&
            samePartialFilter
        );
    });

    if (!matchingIndex) {
        throw new Error(
            `Required unique index missing or invalid in ${collectionName}: ${JSON.stringify(required.key)}`,
        );
    }
}

// ============================================
// VERIFY REQUIRED QUERY INDEX
// ============================================

function verifyQueryIndex(
    collectionName: string,

    indexes: DatabaseIndex[],

    requiredKey: Record<string, number>,
): void {
    const matchingIndex = indexes.find((index) => {
        const sameKey =
            JSON.stringify(
                Object.entries(index.key),
            ) ===
            JSON.stringify(
                Object.entries(requiredKey),
            );

        return (
            sameKey &&
            index.unique !== true &&
            index.sparse !== true &&
            index.partialFilterExpression === undefined
        );
    });

    if (!matchingIndex) {
        throw new Error(
            `Required query index missing or invalid in ${collectionName}: ${JSON.stringify(requiredKey)}`,
        );
    }
}

// ============================================
// INITIALIZE STUDENT WALLET INDEXES
// ============================================

export async function initializeStudentWalletIndexes(): Promise<void> {
    logger.info(
        "Initializing student wallet database indexes",
    );

    // ============================================
    // CREATE DECLARED INDEXES
    // ============================================

    await StudentWalletModel.createIndexes();

    await StudentWalletTransactionModel.createIndexes();

    await StudentWalletRechargeModel.createIndexes();

    // ============================================
    // RETRIEVE DATABASE INDEXES
    // ============================================

    const walletIndexes =
        await StudentWalletModel.listIndexes();

    const transactionIndexes =
        await StudentWalletTransactionModel.listIndexes();

    const rechargeIndexes =
        await StudentWalletRechargeModel.listIndexes();

    // ============================================
    // VERIFY UNIQUE WALLET OWNER INDEX
    // ============================================

    verifyUniqueIndex(
        StudentWalletModel.collection.name,

        walletIndexes,

        {
            key: {
                userId: 1,
            },
        },
    );

    // ============================================
    // VERIFY UNIQUE IDEMPOTENCY KEY INDEX
    // ============================================

    verifyUniqueIndex(
        StudentWalletTransactionModel.collection.name,

        transactionIndexes,

        {
            key: {
                idempotencyKey: 1,
            },
        },
    );

    // ============================================
    // VERIFY USER TRANSACTION HISTORY INDEX
    // ============================================

    verifyQueryIndex(
        StudentWalletTransactionModel.collection.name,

        transactionIndexes,

        {
            userId: 1,

            createdAt: -1,

            _id: -1,
        },
    );

    // ============================================
    // VERIFY TRANSACTION TYPE FILTER INDEX
    // ============================================

    verifyQueryIndex(
        StudentWalletTransactionModel.collection.name,

        transactionIndexes,

        {
            userId: 1,

            type: 1,

            createdAt: -1,

            _id: -1,
        },
    );

    // ============================================
    // VERIFY WALLET TRANSACTION HISTORY INDEX
    // ============================================

    verifyQueryIndex(
        StudentWalletTransactionModel.collection.name,

        transactionIndexes,

        {
            walletId: 1,

            createdAt: -1,

            _id: -1,
        },
    );

    // ============================================
    // VERIFY FINANCIAL REFERENCE INDEX
    // ============================================

    verifyQueryIndex(
        StudentWalletTransactionModel.collection.name,

        transactionIndexes,

        {
            referenceId: 1,

            type: 1,
        },
    );

    // ============================================
    // VERIFY UNIQUE RECHARGE REQUEST INDEX
    // ============================================

    verifyUniqueIndex(
        StudentWalletRechargeModel.collection.name,

        rechargeIndexes,

        {
            key: {
                userId: 1,

                requestId: 1,
            },
        },
    );

    // ============================================
    // VERIFY UNIQUE RECHARGE RECEIPT INDEX
    // ============================================

    verifyUniqueIndex(
        StudentWalletRechargeModel.collection.name,

        rechargeIndexes,

        {
            key: {
                receipt: 1,
            },
        },
    );

    // ============================================
    // VERIFY UNIQUE RAZORPAY ORDER INDEX
    // ============================================

    verifyUniqueIndex(
        StudentWalletRechargeModel.collection.name,

        rechargeIndexes,

        {
            key: {
                razorpayOrderId: 1,
            },

            partialFilterExpression: {
                razorpayOrderId: {
                    $type: "string",
                },
            },
        },
    );

    // ============================================
    // VERIFY UNIQUE RAZORPAY PAYMENT INDEX
    // ============================================

    verifyUniqueIndex(
        StudentWalletRechargeModel.collection.name,

        rechargeIndexes,

        {
            key: {
                razorpayPaymentId: 1,
            },

            partialFilterExpression: {
                razorpayPaymentId: {
                    $type: "string",
                },
            },
        },
    );

    // ============================================
    // VERIFY UNIQUE WALLET TRANSACTION INDEX
    // ============================================

    verifyUniqueIndex(
        StudentWalletRechargeModel.collection.name,

        rechargeIndexes,

        {
            key: {
                walletTransactionId: 1,
            },

            partialFilterExpression: {
                walletTransactionId: {
                    $type: "objectId",
                },
            },
        },
    );

    // ============================================
    // VERIFY RECHARGE HISTORY INDEX
    // ============================================

    verifyQueryIndex(
        StudentWalletRechargeModel.collection.name,

        rechargeIndexes,

        {
            userId: 1,

            createdAt: -1,

            _id: -1,
        },
    );

    // ============================================
    // VERIFY RECHARGE RECOVERY INDEX
    // ============================================

    verifyQueryIndex(
        StudentWalletRechargeModel.collection.name,

        rechargeIndexes,

        {
            status: 1,

            gatewayRequestStartedAt: 1,

            _id: 1,
        },
    );

    // ============================================
    // VERIFY RECHARGE RECOVERY SCHEDULING INDEX
    // ============================================

    verifyQueryIndex(
        StudentWalletRechargeModel.collection.name,

        rechargeIndexes,

        {
            status: 1,

            recoveryRetryAfter: 1,

            _id: 1,
        },
    );

    logger.info(
        "Student wallet recharge database indexes verified successfully",
    );

    logger.info(
        "Student wallet database indexes verified successfully",
    );
}