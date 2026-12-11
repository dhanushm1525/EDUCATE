import { LiveSessionBooking } from "../../domain/entities/LiveSessionBooking";

import {
    ILiveSessionBookingRepository,
    LiveSessionBookingQuery,
    LiveSessionBookingListResult,
} from "../../domain/repositories/liveSessionRepositories/ILiveSessionBookingRepository";

import { LiveSessionBookingStatus } from "../../shared/enums/LiveSessionBookingStatus";

import { LiveSessionBookingModel } from "../database/models/LiveSessionBookingModel";

import { LiveSessionBookingPersistenceMapper } from "../mappers/LiveSessionBookingPersistenceMapper";

interface LiveSessionBookingFilter {
    userId?: string;

    liveSessionId?: string;

    status?: LiveSessionBookingStatus;
}

export class MongoLiveSessionBookingRepository
    implements ILiveSessionBookingRepository {

    async findById(
        bookingId: string,
    ): Promise<LiveSessionBooking | null> {
        const document =
            await LiveSessionBookingModel.findById(
                bookingId,
            );

        return document
            ? LiveSessionBookingPersistenceMapper
                .toDomain(document)
            : null;
    }

    async findBySessionAndUser(
        liveSessionId: string,
        userId: string,
    ): Promise<LiveSessionBooking | null> {
        const document =
            await LiveSessionBookingModel.findOne({
                liveSessionId,
                userId,
            });

        return document
            ? LiveSessionBookingPersistenceMapper
                .toDomain(document)
            : null;
    }

    async findByPaymentId(
        paymentId: string,
    ): Promise<LiveSessionBooking | null> {
        const document =
            await LiveSessionBookingModel.findOne({
                paymentId,
            });

        return document
            ? LiveSessionBookingPersistenceMapper
                .toDomain(document)
            : null;
    }

    async findByUserId(
        userId: string,
        query: LiveSessionBookingQuery,
    ): Promise<LiveSessionBookingListResult> {
        const filter: LiveSessionBookingFilter = {
            userId,
        };

        if (query.status) {
            filter.status = query.status;
        }

        return this.findPaginated(
            filter,
            query,
        );
    }

    async findBySessionId(
        liveSessionId: string,
        query: LiveSessionBookingQuery,
    ): Promise<LiveSessionBookingListResult> {
        const filter: LiveSessionBookingFilter = {
            liveSessionId,
        };

        if (query.status) {
            filter.status = query.status;
        }

        return this.findPaginated(
            filter,
            query,
        );
    }

    async findExpiredReservations(
        now: Date,
        limit: number,
    ): Promise<LiveSessionBooking[]> {
        const documents =
            await LiveSessionBookingModel.find({
                status:
                    LiveSessionBookingStatus.RESERVED,

                reservationExpiresAt: {
                    $lte: now,
                },
            })
                .sort({
                    reservationExpiresAt: 1,
                    _id: 1,
                })
                .limit(limit);

        return documents.map(
            (document) =>
                LiveSessionBookingPersistenceMapper
                    .toDomain(document),
        );
    }

    async hasBookingHistory(
        liveSessionId: string,
    ): Promise<boolean> {
        const document =
            await LiveSessionBookingModel.exists({
                liveSessionId,
            });

        return document !== null;
    }

    private async findPaginated(
        filter: LiveSessionBookingFilter,
        query: LiveSessionBookingQuery,
    ): Promise<LiveSessionBookingListResult> {
        const skip =
            (query.page - 1) * query.limit;

        const [documents, total] =
            await Promise.all([
                LiveSessionBookingModel.find(filter)
                    .sort({
                        createdAt: -1,
                        _id: -1,
                    })
                    .skip(skip)
                    .limit(query.limit),

                LiveSessionBookingModel.countDocuments(
                    filter,
                ),
            ]);

        return {
            bookings: documents.map(
                (document) =>
                    LiveSessionBookingPersistenceMapper
                        .toDomain(document),
            ),

            total,
        };
    }
}