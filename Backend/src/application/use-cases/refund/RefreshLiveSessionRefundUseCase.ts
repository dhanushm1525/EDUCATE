import {
  IRefreshLiveSessionRefundUseCase,
  RefreshLiveSessionRefundInput,
} from "../../interfaces/refund/IRefreshLiveSessionRefundUseCase";

import { IRefundRepository } from "../../../domain/repositories/refundRepositories/IRefundRepository";

import { IPaymentRepository } from "../../../domain/repositories/paymentRepositories/IPaymentRepository";

import { ILiveSessionRefundProcessingService } from "../../interfaces/services/ILiveSessionRefundProcessingService";

import { RefundResponseDTO } from "../../dtos/refund/RefundResponseDTO";

import { RefundResponseMapper } from "../../mappers/RefundResponseMapper";

import { RefundStatus } from "../../../shared/enums/RefundStatus";

import { RevenueSourceType } from "../../../shared/enums/RevenueSourceType";

import { UserRole } from "../../../shared/enums/UserRole";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class RefreshLiveSessionRefundUseCase implements IRefreshLiveSessionRefundUseCase {
  constructor(
    private readonly _refundRepository: IRefundRepository,

    private readonly _paymentRepository: IPaymentRepository,

    private readonly _refundProcessingService: ILiveSessionRefundProcessingService,
  ) {}

  async execute(input: RefreshLiveSessionRefundInput): Promise<RefundResponseDTO> {
    // ============================================
    // VALIDATE REFUND IDENTITY
    // ============================================

    if (!/^[a-fA-F0-9]{24}$/.test(input.refundId)) {
      throw new AppError("Invalid refund identity", HttpStatusCode.BAD_REQUEST);
    }

    const refundId = input.refundId.toLowerCase();

    const userId = input.userId.toLowerCase();

    // ============================================
    // VALIDATE ACTOR ROLE
    // ============================================

    const isAdmin = input.role === UserRole.ADMIN;

    const isLearner = input.role === UserRole.STUDENT || input.role === UserRole.TEACHER;

    if (!isAdmin && !isLearner) {
      throw new AppError("You are not authorized to access refunds", HttpStatusCode.FORBIDDEN);
    }

    // ============================================
    // FIND REFUND
    // ============================================

    const refund = await this._refundRepository.findById(refundId);

    if (!refund || (!isAdmin && refund.userId !== userId)) {
      throw new AppError("Refund not found", HttpStatusCode.NOT_FOUND);
    }

    // ============================================
    // VALIDATE ASSOCIATED PAYMENT
    // ============================================

    const payment = await this._paymentRepository.findById(refund.paymentId);

    if (
      !payment ||
      payment.sourceType !== RevenueSourceType.LIVE_CLASS ||
      payment.userId !== refund.userId ||
      payment.amount !== refund.amount ||
      payment.currency !== refund.currency
    ) {
      throw new AppError("Invalid associated live session payment", HttpStatusCode.CONFLICT);
    }

    // ============================================
    // VALIDATE REFUND SOURCE
    // ============================================

    const validRequestIds = [
      `live-session-unfulfilled:${refund.paymentId}`,

      `live-session-cancelled:${refund.paymentId}`,
    ];

    if (!validRequestIds.includes(refund.requestId)) {
      throw new AppError("Unsupported live session refund request", HttpStatusCode.CONFLICT);
    }

    // ============================================
    // RETURN TERMINAL REFUND STATES
    // ============================================

    if (refund.status === RefundStatus.PROCESSED || refund.status === RefundStatus.FAILED) {
      return RefundResponseMapper.toDTO(refund);
    }

    // ============================================
    // VALIDATE REFUND ELIGIBILITY
    // ============================================

    if (refund.status !== RefundStatus.REQUESTED && refund.status !== RefundStatus.PROCESSING) {
      throw new AppError("Refund is not eligible for processing", HttpStatusCode.CONFLICT);
    }

    // ============================================
    // RESUME EXISTING REFUND PROCESSING
    // ============================================

    await this._refundProcessingService.process(refundId);

    // ============================================
    // RETRIEVE UPDATED REFUND
    // ============================================

    const updatedRefund = await this._refundRepository.findById(refundId);

    if (!updatedRefund) {
      throw new AppError("Unable to retrieve updated refund", HttpStatusCode.INTERNAL_SERVER_ERROR);
    }

    return RefundResponseMapper.toDTO(updatedRefund);
  }
}
