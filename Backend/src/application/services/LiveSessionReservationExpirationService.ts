import { ILiveSessionBookingRepository } from "../../domain/repositories/liveSessionRepositories/ILiveSessionBookingRepository";

import { ILiveSessionReservationExpirationTransaction } from "../interfaces/services/ILiveSessionReservationExpirationTransaction";

import {
    ILiveSessionReservationExpirationService,
    ReservationExpirationBatchResult,
} from "../interfaces/services/ILiveSessionReservationExpirationService";

export class LiveSessionReservationExpirationService
    implements ILiveSessionReservationExpirationService {

    constructor(

        private readonly _bookingRepository:
            ILiveSessionBookingRepository,

        private readonly _expirationTransaction:
            ILiveSessionReservationExpirationTransaction,

    ) { }

    async processBatch(
        limit: number,
    ): Promise<ReservationExpirationBatchResult> {

        if (
            !Number.isSafeInteger(limit) ||
            limit < 1 ||
            limit > 100
        ) {

            throw new Error(
                "Expiration batch limit must be between 1 and 100",
            );
        }

        const bookings =
            await this._bookingRepository
                .findExpiredReservations(
                    new Date(),
                    limit,
                );

        const result: ReservationExpirationBatchResult = {

            scanned: bookings.length,

            expired: 0,

            skipped: 0,

            failed: 0,

            failures: [],
        };

        for (const booking of bookings) {

            try {

                if (
                    !booking.bookingId ||
                    !booking.reservationAttemptId
                ) {

                    throw new Error(
                        "Invalid reservation identity",
                    );
                }

                const expirationResult =
                    await this._expirationTransaction
                        .execute({

                            bookingId:
                                booking.bookingId,

                            reservationAttemptId:
                                booking.reservationAttemptId,
                        });

                if (expirationResult.expired) {

                    result.expired += 1;

                } else {

                    result.skipped += 1;
                }

            } catch (error: unknown) {

                result.failed += 1;

                result.failures.push({

                    bookingId:
                        booking.bookingId ?? "unknown",

                    reservationAttemptId:
                        booking.reservationAttemptId ??
                        "unknown",

                    message:
                        error instanceof Error
                            ? error.message
                            : "Unknown expiration error",
                });
            }
        }

        return result;
    }
}