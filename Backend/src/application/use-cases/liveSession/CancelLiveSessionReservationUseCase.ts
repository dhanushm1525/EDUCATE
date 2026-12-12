import { ICancelLiveSessionReservationUseCase } from "../../interfaces/liveSession/ICancelLiveSessionReservationUseCase";

import { ILiveSessionReservationCancellationTransaction } from "../../interfaces/services/ILiveSessionReservationCancellationTransaction";

import { CancelLiveSessionReservationDTO } from "../../dtos/liveSessions/CancelLiveSessionReservationDTO";

import { LiveSessionBookingResponseMapper } from "../../mappers/LiveSessionBookingResponseMapper";

import { LiveSessionValidationService } from "../../services/LiveSessionValidationService";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class CancelLiveSessionReservationUseCase
    implements ICancelLiveSessionReservationUseCase {

    constructor(

        private readonly _cancellationTransaction:
            ILiveSessionReservationCancellationTransaction,

        private readonly _validationService:
            LiveSessionValidationService,

    ) { }

    async execute(

        bookingId: string,

        userId: string,

        reservationAttemptId: string,

    ): Promise<CancelLiveSessionReservationDTO> {

        // ============================================
        // VALIDATE RESOURCE IDENTITIES
        // ============================================

        this._validationService.validateId(
            bookingId,
        );

        this._validationService.validateId(
            userId,
        );

        const uuidPattern =
            /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

        if (
            typeof reservationAttemptId !== "string" ||

            !uuidPattern.test(reservationAttemptId)
        ) {

            throw new AppError(
                "Invalid reservation attempt identity",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        // ============================================
        // EXECUTE CANCELLATION TRANSACTION
        // ============================================

        const result =
            await this._cancellationTransaction.execute({

                bookingId:
                    bookingId.toLowerCase(),

                userId:
                    userId.toLowerCase(),

                reservationAttemptId:
                    reservationAttemptId.toLowerCase(),
            });

        // ============================================
        // MAP RESPONSE
        // ============================================

        return {

            booking:
                LiveSessionBookingResponseMapper
                    .toDTO(result.booking),

            alreadyReleased:
                result.alreadyReleased,
        };
    }
} 