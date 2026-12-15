import { IGetMyLiveSessionBookingsUseCase } from "../../interfaces/liveSession/IGetMyLiveSessionBookingsUseCase";

import { ILiveSessionBookingRepository } from "../../../domain/repositories/liveSessionRepositories/ILiveSessionBookingRepository";

import { ILiveSessionBookingResponseService } from "../../interfaces/services/ILiveSessionBookingResponseService";

import {
  GetMyLiveSessionBookingsDTO,
  MyLiveSessionBookingsResponseDTO,
} from "../../dtos/liveSessions/GetMyLiveSessionBookingsDTO";

import { LiveSessionValidationService } from "../../services/LiveSessionValidationService";

export class GetMyLiveSessionBookingsUseCase
  implements IGetMyLiveSessionBookingsUseCase {
  constructor(
    private readonly _bookingRepository: ILiveSessionBookingRepository,

    private readonly _validationService: LiveSessionValidationService,

    private readonly _responseService: ILiveSessionBookingResponseService,
  ) { }

  async execute(
    userId: string,

    dto: GetMyLiveSessionBookingsDTO,
  ): Promise<MyLiveSessionBookingsResponseDTO> {
    // ============================================
    // VALIDATE REQUEST
    // ============================================

    this._validationService.validateId(userId);

    this._validationService.validatePagination(
      dto.page,

      dto.limit,
    );

    // ============================================
    // FETCH OWNED BOOKINGS
    // ============================================

    const result =
      await this._bookingRepository.findByUserId(
        userId.toLowerCase(),

        {
          page: dto.page,

          limit: dto.limit,

          status: dto.status,
        },
      );

    // ============================================
    // BUILD ENRICHED BOOKING RESPONSES
    // ============================================

    const bookings =
      await this._responseService.toDTOList(
        result.bookings,
      );

    // ============================================
    // RETURN PAGINATED RESPONSE
    // ============================================

    return {
      bookings,

      pagination: {
        page: dto.page,

        limit: dto.limit,

        total: result.total,

        totalPages: Math.ceil(
          result.total / dto.limit,
        ),
      },
    };
  }
}