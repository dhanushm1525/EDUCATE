import { StudentWalletModel } from "./models/StudentWalletModel";

import { StudentWalletTransactionModel } from "./models/StudentWalletTransactionModel";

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
// VERIFY REQUIRED UNIQUE INDEX
// ============================================

function verifyUniqueIndex(
    collectionName: string,

    indexes: DatabaseIndex[],

    requiredKey: Record<string, number>,
): void {
    const matchingIndex = indexes.find(
        (index) => {
            const sameKey =
                JSON.stringify(
                    Object.entries(index.key),
                ) ===
                JSON.stringify(
                    Object.entries(requiredKey),
                );

            return (
                sameKey &&
                index.unique === true &&
                index.sparse !== true &&
                index.partialFilterExpression === undefined
            );
        },
    );

    if (!matchingIndex) {
        throw new Error(
            `Required unique index missing or invalid in ${collectionName}: ${JSON.stringify(requiredKey)}`,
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
    const matchingIndex = indexes.find(
        (index) => {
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
        },
    );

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

    // ============================================
    // RETRIEVE DATABASE INDEXES
    // ============================================

    const walletIndexes =
        await StudentWalletModel.listIndexes();

    const transactionIndexes =
        await StudentWalletTransactionModel.listIndexes();

    // ============================================
    // VERIFY UNIQUE WALLET OWNER INDEX
    // ============================================

    verifyUniqueIndex(
        StudentWalletModel.collection.name,

        walletIndexes,

        {
            userId: 1,
        },
    );

    // ============================================
    // VERIFY UNIQUE IDEMPOTENCY KEY INDEX
    // ============================================

    verifyUniqueIndex(
        StudentWalletTransactionModel.collection.name,

        transactionIndexes,

        {
            idempotencyKey: 1,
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

    logger.info(
        "Student wallet database indexes verified successfully",
    );
}