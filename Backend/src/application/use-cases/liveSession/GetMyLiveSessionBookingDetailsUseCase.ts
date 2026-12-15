import { IGetMyLiveSessionBookingDetailsUseCase } from "../../interfaces/liveSession/IGetMyLiveSessionBookingDetailsUseCase";

import { ILiveSessionBookingRepository } from "../../../domain/repositories/liveSessionRepositories/ILiveSessionBookingRepository";

import { ILiveSessionBookingResponseService } from "../../interfaces/services/ILiveSessionBookingResponseService";

import { MyLiveSessionBookingResponseDTO } from "../../dtos/liveSessions/MyLiveSessionBookingResponseDTO";

import { LiveSessionValidationService } from "../../services/LiveSessionValidationService";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class GetMyLiveSessionBookingDetailsUseCase
  implements IGetMyLiveSessionBookingDetailsUseCase
{
  constructor(
    private readonly _bookingRepository: ILiveSessionBookingRepository,

    private readonly _validationService: LiveSessionValidationService,

    private readonly _responseService: ILiveSessionBookingResponseService,
  ) {}

  async execute(
    bookingId: string,

    userId: string,
  ): Promise<MyLiveSessionBookingResponseDTO> {
    // ============================================
    // VALIDATE RESOURCE IDENTITIES
    // ============================================

    this._validationService.validateId(bookingId);

    this._validationService.validateId(userId);

    // ============================================
    // FIND BOOKING
    // ============================================

    const booking =
      await this._bookingRepository.findById(
        bookingId.toLowerCase(),
      );

    // ============================================
    // VALIDATE BOOKING OWNERSHIP
    // ============================================

    if (
      !booking ||
      booking.userId !== userId.toLowerCase()
    ) {
      throw new AppError(
        "Live session booking not found",

        HttpStatusCode.NOT_FOUND,
      );
    }

    // ============================================
    // RETURN ENRICHED BOOKING RESPONSE
    // ============================================

    return this._responseService.toDTO(booking);
  }
}