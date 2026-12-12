import { ILiveSessionCheckoutIntentRepository } from "../../domain/repositories/liveSessionRepositories/ILiveSessionCheckoutIntentRepository";

import { LiveSessionCheckoutIntent } from "../../domain/entities/LiveSessionCheckoutIntent";

import { LiveSessionCheckoutIntentStatus } from "../../shared/enums/LiveSessionCheckoutIntentStatus";

import { LiveSessionCheckoutIntentModel } from "../database/models/LiveSessionCheckoutIntentModel";

import { LiveSessionCheckoutIntentPersistenceMapper } from "../mappers/LiveSessionCheckoutIntentPersistenceMapper";

export class MongoLiveSessionCheckoutIntentRepository
    implements ILiveSessionCheckoutIntentRepository {

    async findById(
        checkoutIntentId: string,
    ): Promise<LiveSessionCheckoutIntent | null> {
        const document =
            await LiveSessionCheckoutIntentModel.findById(
                checkoutIntentId,
            );

        return document
            ? LiveSessionCheckoutIntentPersistenceMapper.toDomain(
                document,
            )
            : null;
    }

    async findByReservationAttemptId(
        reservationAttemptId: string,
    ): Promise<LiveSessionCheckoutIntent | null> {
        const document =
            await LiveSessionCheckoutIntentModel.findOne({
                reservationAttemptId:
                    reservationAttemptId.toLowerCase(),
            });

        return document
            ? LiveSessionCheckoutIntentPersistenceMapper.toDomain(
                document,
            )
            : null;
    }

    async findByReceipt(
        receipt: string,
    ): Promise<LiveSessionCheckoutIntent | null> {
        const document =
            await LiveSessionCheckoutIntentModel.findOne({
                receipt,
            });

        return document
            ? LiveSessionCheckoutIntentPersistenceMapper.toDomain(
                document,
            )
            : null;
    }

    async findByRazorpayOrderId(
        razorpayOrderId: string,
    ): Promise<LiveSessionCheckoutIntent | null> {
        const document =
            await LiveSessionCheckoutIntentModel.findOne({
                razorpayOrderId,
            });

        return document
            ? LiveSessionCheckoutIntentPersistenceMapper.toDomain(
                document,
            )
            : null;
    }

    async findByPaymentId(
        paymentId: string,
    ): Promise<LiveSessionCheckoutIntent | null> {
        const document =
            await LiveSessionCheckoutIntentModel.findOne({
                paymentId,
            });

        return document
            ? LiveSessionCheckoutIntentPersistenceMapper.toDomain(
                document,
            )
            : null;
    }

    async findByBookingId(
        bookingId: string,
    ): Promise<LiveSessionCheckoutIntent[]> {
        const documents =
            await LiveSessionCheckoutIntentModel.find({
                bookingId,
            }).sort({
                createdAt: -1,
                _id: -1,
            });

        return documents.map((document) =>
            LiveSessionCheckoutIntentPersistenceMapper.toDomain(
                document,
            ),
        );
    }

    async findReconciliationCandidates(
        updatedBefore: Date,
        limit: number,
    ): Promise<LiveSessionCheckoutIntent[]> {
        if (
            !(updatedBefore instanceof Date) ||
            !Number.isFinite(updatedBefore.getTime())
        ) {
            throw new Error(
                "Invalid reconciliation cutoff time",
            );
        }

        if (
            !Number.isSafeInteger(limit) ||
            limit < 1 ||
            limit > 100
        ) {
            throw new Error(
                "Reconciliation batch size must be between 1 and 100",
            );
        }

        const documents =
            await LiveSessionCheckoutIntentModel.find({
                status: {
                    $in: [
                        LiveSessionCheckoutIntentStatus.CREATING,

                        LiveSessionCheckoutIntentStatus.RECONCILIATION_REQUIRED,
                    ],
                },

                updatedAt: {
                    $lte: updatedBefore,
                },
            })
                .sort({
                    updatedAt: 1,
                    _id: 1,
                })
                .limit(limit);

        return documents.map((document) =>
            LiveSessionCheckoutIntentPersistenceMapper.toDomain(
                document,
            ),
        );
    }

    async findExpiredClaims(
        expiredBefore: Date,
        limit: number,
    ): Promise<LiveSessionCheckoutIntent[]> {

        this.validateRecoveryQuery(
            expiredBefore,
            limit,
        );

        const documents =
            await LiveSessionCheckoutIntentModel
                .find({
                    status:
                        LiveSessionCheckoutIntentStatus.CLAIMED,

                    reservationExpiresAt: {
                        $lte: expiredBefore,
                    },

                    gatewayRequestStartedAt: {
                        $exists: false,
                    },

                    razorpayOrderId: {
                        $exists: false,
                    },

                    paymentId: {
                        $exists: false,
                    },
                })
                .sort({
                    reservationExpiresAt: 1,
                    _id: 1,
                })
                .limit(limit)
                .exec();

        return documents.map((document) =>
            LiveSessionCheckoutIntentPersistenceMapper
                .toDomain(document),
        );
    }

    async findStaleGatewayRequests(
        startedBefore: Date,
        limit: number,
    ): Promise<LiveSessionCheckoutIntent[]> {

        this.validateRecoveryQuery(
            startedBefore,
            limit,
        );

        const documents =
            await LiveSessionCheckoutIntentModel
                .find({
                    status:
                        LiveSessionCheckoutIntentStatus.CREATING,

                    gatewayRequestStartedAt: {
                        $lte: startedBefore,
                    },

                    paymentId: {
                        $exists: false,
                    },
                })
                .sort({
                    gatewayRequestStartedAt: 1,
                    _id: 1,
                })
                .limit(limit)
                .exec();

        return documents.map((document) =>
            LiveSessionCheckoutIntentPersistenceMapper
                .toDomain(document),
        );
    }

    private validateRecoveryQuery(
        cutoff: Date,
        limit: number,
    ): void {

        if (
            !(cutoff instanceof Date) ||
            !Number.isFinite(cutoff.getTime())
        ) {

            throw new Error(
                "Invalid checkout recovery cutoff date",
            );
        }

        if (
            !Number.isSafeInteger(limit) ||
            limit < 1 ||
            limit > 100
        ) {

            throw new Error(
                "Checkout recovery batch size must be between 1 and 100",
            );
        }
    }
}