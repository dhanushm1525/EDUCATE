import { IGetMyRefundsUseCase } from "../../interfaces/refund/IGetMyRefundsUseCase";

import { IRefundRepository } from "../../../domain/repositories/refundRepositories/IRefundRepository";

import { GetMyRefundsQueryDTO, MyRefundsResponseDTO } from "../../dtos/refund/RefundResponseDTO";

import { RefundResponseMapper } from "../../mappers/RefundResponseMapper";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class GetMyRefundsUseCase implements IGetMyRefundsUseCase {
  constructor(private readonly _refundRepository: IRefundRepository) {}

  async execute(userId: string, query: GetMyRefundsQueryDTO): Promise<MyRefundsResponseDTO> {
    // ============================================
    // VALIDATE PAGINATION
    // ============================================

    const { page, limit, status } = query;

    if (
      !Number.isSafeInteger(page) ||
      page < 1 ||
      page > 100_000 ||
      !Number.isSafeInteger(limit) ||
      limit < 1 ||
      limit > 50
    ) {
      throw new AppError("Invalid refund pagination parameters", HttpStatusCode.BAD_REQUEST);
    }

    // ============================================
    // RETRIEVE AUTHENTICATED USER REFUNDS
    // ============================================

    const result = await this._refundRepository.findAll({
      userId: userId.toLowerCase(),

      page,

      limit,

      status,
    });

    // ============================================
    // MAP RESPONSE
    // ============================================

    return {
      refunds: RefundResponseMapper.toDTOList(result.refunds),

      pagination: {
        page,

        limit,

        total: result.total,

        totalPages: Math.ceil(result.total / limit),
      },
    };
  }
}
