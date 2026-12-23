import {
  IRequestLiveSessionEarningsReleaseUseCase,
  RequestLiveSessionEarningsReleaseInput,
} from "../../interfaces/liveSession/IRequestLiveSessionEarningsReleaseUseCase";

import { LiveSessionEarningsReleaseRequestResponseDTO } from "../../dtos/liveSessions/LiveSessionEarningsReleaseRequestDTO";

import { ILiveSessionRepository } from "../../../domain/repositories/liveSessionRepositories/ILiveSessionRepository";

import { LiveSessionValidationService } from "../../services/LiveSessionValidationService";

import { LiveSessionStatus } from "../../../shared/enums/LiveSessionStatus";

import { LiveSessionCompletionStatus } from "../../../shared/enums/LiveSessionCompletionStatus";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class RequestLiveSessionEarningsReleaseUseCase
  implements IRequestLiveSessionEarningsReleaseUseCase {
  constructor(
    private readonly _liveSessionRepository:
      ILiveSessionRepository,

    private readonly _validationService:
      LiveSessionValidationService,
  ) {}

  async execute(
    input: RequestLiveSessionEarningsReleaseInput,
  ): Promise<LiveSessionEarningsReleaseRequestResponseDTO> {
    const {
      liveSessionId,
      teacherId,
    } = input;

    // ============================================
    // VALIDATE REQUEST REASON
    // ============================================

    if (typeof input.reason !== "string") {
      throw new AppError(
        "A valid release request reason is required",
        HttpStatusCode.BAD_REQUEST,
      );
    }

    const reason = input.reason.trim();

    if (
      reason.length < 10 ||
      reason.length > 1000
    ) {
      throw new AppError(
        "Reason must contain between 10 and 1000 characters",
        HttpStatusCode.BAD_REQUEST,
      );
    }

    // ============================================
    // VALIDATE SESSION OWNERSHIP
    // ============================================

    const session =
      await this._validationService.getOwnedSession(
        liveSessionId,
        teacherId,
      );

    // ============================================
    // VALIDATE SESSION COMPLETION
    // ============================================

    if (
      session.status !==
      LiveSessionStatus.COMPLETED
    ) {
      throw new AppError(
        "Only completed live sessions are eligible for earnings release requests",
        HttpStatusCode.CONFLICT,
      );
    }

    // ============================================
    // CHECK EXISTING EARNINGS SETTLEMENT
    // ============================================

    if (session.earningsReleasedAt != null) {
      throw new AppError(
        "Earnings for this live session have already been released",
        HttpStatusCode.CONFLICT,
      );
    }

    // ============================================
    // VALIDATE COMPLETION REVIEW STATUS
    // ============================================

    if (
      session.completionStatus !==
      LiveSessionCompletionStatus.REVIEW_REQUIRED
    ) {
      throw new AppError(
        "This live session is not awaiting administrative review",
        HttpStatusCode.CONFLICT,
      );
    }

    // ============================================
    // CHECK CONFIRMED BOOKINGS
    // ============================================

    if (
      !Number.isSafeInteger(
        session.confirmedSeats,
      ) ||
      session.confirmedSeats <= 0
    ) {
      throw new AppError(
        "This live session has no confirmed bookings eligible for earnings release",
        HttpStatusCode.CONFLICT,
      );
    }

    // ============================================
    // PREVENT DUPLICATE REQUESTS
    // ============================================

    if (
      session.earningsReleaseRequestedAt != null ||
      session.earningsReleaseRequestReason != null
    ) {
      throw new AppError(
        "An earnings release request has already been submitted for this session",
        HttpStatusCode.CONFLICT,
      );
    }

    // ============================================
    // CHECK EXISTING ADMINISTRATIVE DECISION
    // ============================================

    if (
      session.completionReviewedBy != null ||
      session.completionReviewedAt != null ||
      session.completionReviewReason != null ||
      session.completionValidatedAt != null
    ) {
      throw new AppError(
        "This live session has already been reviewed",
        HttpStatusCode.CONFLICT,
      );
    }

    // ============================================
    // VALIDATE SESSION VERSION
    // ============================================

    if (
      !session.liveSessionId ||
      !(session.updatedAt instanceof Date) ||
      !Number.isFinite(
        session.updatedAt.getTime(),
      )
    ) {
      throw new AppError(
        "Invalid live session information",
        HttpStatusCode.CONFLICT,
      );
    }

    // ============================================
    // SUBMIT RELEASE REQUEST ATOMICALLY
    // ============================================

    const updatedSession =
      await this._liveSessionRepository
        .requestEarningsRelease(
          session.liveSessionId,

          session.teacherId,

          reason,

          session.updatedAt,
        );

    if (!updatedSession) {
      throw new AppError(
        "Live session information has changed. Please refresh and try again.",
        HttpStatusCode.CONFLICT,
      );
    }

    // ============================================
    // VALIDATE PERSISTED REQUEST
    // ============================================

    if (
      !updatedSession.liveSessionId ||
      !updatedSession.earningsReleaseRequestReason ||
      !(updatedSession.earningsReleaseRequestedAt instanceof Date) ||
      !Number.isFinite(
        updatedSession.earningsReleaseRequestedAt.getTime(),
      )
    ) {
      throw new AppError(
        "Failed to retrieve the submitted earnings release request",
        HttpStatusCode.INTERNAL_SERVER_ERROR,
      );
    }

    // ============================================
    // RETURN RESPONSE
    // ============================================

    return {
      liveSessionId:
        updatedSession.liveSessionId,

      completionStatus:
        updatedSession.completionStatus,

      earningsReleaseRequestReason:
        updatedSession.earningsReleaseRequestReason,

      earningsReleaseRequestedAt:
        updatedSession.earningsReleaseRequestedAt
          .toISOString(),
    };
  }
}