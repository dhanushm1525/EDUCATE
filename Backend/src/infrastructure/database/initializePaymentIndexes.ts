import { PaymentModel } from "./models/PaymentModel";

import { logger } from "../services/logger";

interface RequiredUniqueIndex {
    key: Record<string, number>;
    sparse?: boolean;
    partialFilterExpression?: Record<string, unknown>;
}

interface DatabaseIndex {
    key: Record<string, unknown>;
    unique?: boolean;
    sparse?: boolean;
    partialFilterExpression?: unknown;
}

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

function verifyUniqueIndex(
    indexes: DatabaseIndex[],
    required: RequiredUniqueIndex,
): void {
    const matchingIndex = indexes.find((index) => {
        const sameKey =
            JSON.stringify(Object.entries(index.key)) ===
            JSON.stringify(Object.entries(required.key));

        const sameSparseConfiguration =
            Boolean(index.sparse) ===
            Boolean(required.sparse);

        const samePartialFilter =
            JSON.stringify(
                normalizeValue(index.partialFilterExpression),
            ) ===
            JSON.stringify(
                normalizeValue(required.partialFilterExpression),
            );

        return (
            sameKey &&
            index.unique === true &&
            sameSparseConfiguration &&
            samePartialFilter
        );
    });

    if (!matchingIndex) {
        throw new Error(
            `Required payment index missing or invalid: ${
                JSON.stringify(required.key)
            }`,
        );
    }
}

export async function initializePaymentIndexes(): Promise<void> {
    logger.info("Initializing payment database indexes");

    await PaymentModel.createIndexes();

    const indexes = await PaymentModel.listIndexes();

    const requiredIndexes: RequiredUniqueIndex[] = [
        {
            key: {
                razorpayOrderId: 1,
            },
        },
        {
            key: {
                razorpayPaymentId: 1,
            },
            sparse: true,
        },
        {
            key: {
                couponRedemptionId: 1,
            },
            partialFilterExpression: {
                couponRedemptionId: {
                    $type: "objectId",
                },
            },
        },
        {
            key: {
                reservationAttemptId: 1,
            },
            partialFilterExpression: {
                reservationAttemptId: {
                    $type: "string",
                },
            },
        },
    ];

    for (const requiredIndex of requiredIndexes) {
        verifyUniqueIndex(indexes, requiredIndex);
    }

    logger.info(
        "Payment database indexes verified successfully",
    );
}