import { LiveSessionModel } from "./models/LiveSessionModel";
import { LiveSessionBookingModel } from "./models/LiveSessionBookingModel";
import { LiveSessionScheduleGuardModel } from "./models/LiveSessionScheduleGuardModel";
import { LiveSessionAttendanceModel } from "./models/LiveSessionAttendanceModel";
import { AttendanceIntervalModel } from "./models/AttendanceIntervalModel";
import { LiveSessionCheckoutIntentModel } from "./models/LiveSessionCheckoutIntentModel";
import { RefundModel } from "./models/RefundModel";

import { logger } from "../services/logger";

interface RequiredUniqueIndex {
    key: Record<string, number>;

    partialFilterExpression?: Record<string, unknown>;
}

interface DatabaseIndex {
    key: Record<string, unknown>;

    unique?: boolean;

    sparse?: boolean;

    partialFilterExpression?: unknown;
}

function normalizeValue(
    value: unknown,
): unknown {
    if (Array.isArray(value)) {
        return value.map(normalizeValue);
    }

    if (
        value !== null &&
        typeof value === "object"
    ) {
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

export async function initializeLiveSessionIndexes():
    Promise<void> {

    logger.info(
        "Initializing live session database indexes",
    );

    // ============================================
    // CREATE DECLARED INDEXES
    // ============================================

    await LiveSessionScheduleGuardModel.createIndexes();

    await LiveSessionModel.createIndexes();

    await LiveSessionBookingModel.createIndexes();

    await LiveSessionAttendanceModel.createIndexes();

    await AttendanceIntervalModel.createIndexes();

    await LiveSessionCheckoutIntentModel.createIndexes();

    await RefundModel.createIndexes();

    // ============================================
    // RETRIEVE EXISTING DATABASE INDEXES
    // ============================================

    const guardIndexes =
        await LiveSessionScheduleGuardModel.listIndexes();

    const sessionIndexes =
        await LiveSessionModel.listIndexes();

    const bookingIndexes =
        await LiveSessionBookingModel.listIndexes();

    const attendanceIndexes =
        await LiveSessionAttendanceModel.listIndexes();

    const intervalIndexes =
        await AttendanceIntervalModel.listIndexes();

    const checkoutIntentIndexes =
        await LiveSessionCheckoutIntentModel.listIndexes();

    const refundIndexes =
        await RefundModel.listIndexes();

    // ============================================
    // VERIFY SCHEDULING GUARD INDEX
    // ============================================

    verifyUniqueIndex(
        LiveSessionScheduleGuardModel.collection.name,
        guardIndexes,
        {
            key: {
                teacherId: 1,
            },
        },
    );

    // ============================================
    // VERIFY LIVE SESSION INDEX
    // ============================================

    verifyUniqueIndex(
        LiveSessionModel.collection.name,
        sessionIndexes,
        {
            key: {
                roomName: 1,
            },

            partialFilterExpression: {
                roomName: {
                    $type: "string",
                },
            },
        },
    );

    // ============================================
    // VERIFY BOOKING INDEXES
    // ============================================

    verifyUniqueIndex(
        LiveSessionBookingModel.collection.name,
        bookingIndexes,
        {
            key: {
                liveSessionId: 1,
                userId: 1,
            },
        },
    );

    verifyUniqueIndex(
        LiveSessionBookingModel.collection.name,
        bookingIndexes,
        {
            key: {
                reservationAttemptId: 1,
            },
        },
    );

    verifyUniqueIndex(
        LiveSessionBookingModel.collection.name,
        bookingIndexes,
        {
            key: {
                paymentId: 1,
            },

            partialFilterExpression: {
                paymentId: {
                    $type: "objectId",
                },
            },
        },
    );

    verifyUniqueIndex(
        LiveSessionBookingModel.collection.name,
        bookingIndexes,
        {
            key: {
                checkoutIntentId: 1,
            },

            partialFilterExpression: {
                checkoutIntentId: {
                    $type: "objectId",
                },
            },
        },
    );

    // ============================================
    // VERIFY CHECKOUT INTENT INDEXES
    // ============================================

    verifyUniqueIndex(
        LiveSessionCheckoutIntentModel.collection.name,
        checkoutIntentIndexes,
        {
            key: {
                reservationAttemptId: 1,
            },
        },
    );

    verifyUniqueIndex(
        LiveSessionCheckoutIntentModel.collection.name,
        checkoutIntentIndexes,
        {
            key: {
                receipt: 1,
            },
        },
    );

    verifyUniqueIndex(
        LiveSessionCheckoutIntentModel.collection.name,
        checkoutIntentIndexes,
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

    verifyUniqueIndex(
        LiveSessionCheckoutIntentModel.collection.name,
        checkoutIntentIndexes,
        {
            key: {
                paymentId: 1,
            },

            partialFilterExpression: {
                paymentId: {
                    $type: "objectId",
                },
            },
        },
    );

    // ============================================
    // VERIFY CHECKOUT RECOVERY QUERY INDEXES
    // ============================================

    verifyQueryIndex(
        LiveSessionCheckoutIntentModel.collection.name,
        checkoutIntentIndexes,
        {
            status: 1,
            reservationExpiresAt: 1,
            _id: 1,
        },
    );

    verifyQueryIndex(
        LiveSessionCheckoutIntentModel.collection.name,
        checkoutIntentIndexes,
        {
            status: 1,
            gatewayRequestStartedAt: 1,
            _id: 1,
        },
    );

    logger.info(
        "Live session checkout intent indexes verified successfully",
    );

    // ============================================
    // VERIFY ATTENDANCE INDEXES
    // ============================================

    verifyUniqueIndex(
        LiveSessionAttendanceModel.collection.name,
        attendanceIndexes,
        {
            key: {
                liveSessionId: 1,
                userId: 1,
            },
        },
    );

    verifyUniqueIndex(
        LiveSessionAttendanceModel.collection.name,
        attendanceIndexes,
        {
            key: {
                liveSessionId: 1,
                isHost: 1,
            },

            partialFilterExpression: {
                isHost: true,
            },
        },
    );

    verifyUniqueIndex(
        AttendanceIntervalModel.collection.name,
        intervalIndexes,
        {
            key: {
                connectionId: 1,
            },
        },
    );

    // ============================================
    // VERIFY REFUND INDEXES
    // ============================================

    verifyUniqueIndex(
        RefundModel.collection.name,
        refundIndexes,
        {
            key: {
                requestId: 1,
            },
        },
    );

    verifyUniqueIndex(
        RefundModel.collection.name,
        refundIndexes,
        {
            key: {
                razorpayRefundId: 1,
            },

            partialFilterExpression: {
                razorpayRefundId: {
                    $type: "string",
                },
            },
        },
    );

    logger.info(
        "Live session database indexes verified successfully",
    );
}