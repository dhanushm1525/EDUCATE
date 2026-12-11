import { IGetMyLiveSessionBookingsUseCase } from "../../interfaces/liveSession/IGetMyLiveSessionBookingsUseCase";

import { ILiveSessionBookingRepository } from "../../../domain/repositories/liveSessionRepositories/ILiveSessionBookingRepository";

import {
    GetMyLiveSessionBookingsDTO,
    MyLiveSessionBookingsResponseDTO,
} from "../../dtos/liveSessions/GetMyLiveSessionBookingsDTO";

import { LiveSessionBookingResponseMapper } from "../../mappers/LiveSessionBookingResponseMapper";

import { LiveSessionValidationService } from "../../services/LiveSessionValidationService";

export class GetMyLiveSessionBookingsUseCase
    implements IGetMyLiveSessionBookingsUseCase {

    constructor(

        private readonly _bookingRepository:
            ILiveSessionBookingRepository,

        private readonly _validationService:
            LiveSessionValidationService,

    ) { }

    async execute(
        userId: string,
        dto: GetMyLiveSessionBookingsDTO,
    ): Promise<MyLiveSessionBookingsResponseDTO> {

        this._validationService.validateId(
            userId,
        );

        this._validationService.validatePagination(
            dto.page,
            dto.limit,
        );

        const result =
            await this._bookingRepository
                .findByUserId(
                    userId.toLowerCase(),
                    {
                        page: dto.page,

                        limit: dto.limit,

                        status: dto.status,
                    },
                );

        return {

            bookings:
                LiveSessionBookingResponseMapper
                    .toDTOList(
                        result.bookings,
                    ),

            pagination: {

                page: dto.page,

                limit: dto.limit,

                total: result.total,

                totalPages:
                    Math.ceil(
                        result.total / dto.limit,
                    ),
            },
        };
    }
}