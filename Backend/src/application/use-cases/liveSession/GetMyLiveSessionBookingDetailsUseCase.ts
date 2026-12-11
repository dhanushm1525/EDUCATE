import { IGetMyLiveSessionBookingDetailsUseCase } from "../../interfaces/liveSession/IGetMyLiveSessionBookingDetailsUseCase";

import { ILiveSessionBookingRepository } from "../../../domain/repositories/liveSessionRepositories/ILiveSessionBookingRepository";

import { LiveSessionBookingResponseDTO } from "../../dtos/liveSessions/LiveSessionBookingResponseDTO";

import { LiveSessionBookingResponseMapper } from "../../mappers/LiveSessionBookingResponseMapper";

import { LiveSessionValidationService } from "../../services/LiveSessionValidationService";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class GetMyLiveSessionBookingDetailsUseCase
    implements IGetMyLiveSessionBookingDetailsUseCase {

    constructor(

        private readonly _bookingRepository:
            ILiveSessionBookingRepository,

        private readonly _validationService:
            LiveSessionValidationService,

    ) { }

    async execute(
        bookingId: string,
        userId: string,
    ): Promise<LiveSessionBookingResponseDTO> {

        this._validationService.validateId(
            bookingId,
        );

        this._validationService.validateId(
            userId,
        );

        const booking =
            await this._bookingRepository.findById(
                bookingId.toLowerCase(),
            );

        if (
            !booking ||
            booking.userId !== userId.toLowerCase()
        ) {

            throw new AppError(
                "Live session booking not found",
                HttpStatusCode.NOT_FOUND,
            );
        }

        return LiveSessionBookingResponseMapper.toDTO(
            booking,
        );
    }
}