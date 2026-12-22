import { IEndLiveSessionUseCase } from "../../interfaces/liveSession/IEndLiveSessionUseCase";

import { ILiveSessionRepository } from "../../../domain/repositories/liveSessionRepositories/ILiveSessionRepository";

import { ILiveSessionStatusPolicy } from "../../../domain/policies/LiveSessionStatusPolicy";

import { ILiveSessionClassroomNotifier } from "../../interfaces/services/ILiveSessionClassroomNotifier";

import { ILogger } from "../../interfaces/services/ILogger";

import { LiveSessionValidationService } from "../../services/LiveSessionValidationService";

import { LiveSessionSettlementService } from "../../services/LiveSessionSettlementService";

import { LiveSessionResponseDTO } from "../../dtos/liveSessions/LiveSessionResponseDTO";

import { LiveSessionResponseMapper } from "../../mappers/LiveSessionResponseMapper";

import { LiveSession } from "../../../domain/entities/LiveSession";

import { LiveSessionStatus } from "../../../shared/enums/LiveSessionStatus";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class EndLiveSessionUseCase
  implements IEndLiveSessionUseCase {
  private static readonly MAX_END_ATTEMPTS = 3;

  constructor(
    private readonly _liveSessionRepository:
      ILiveSessionRepository,

    private readonly _statusPolicy:
      ILiveSessionStatusPolicy,

    private readonly _validationService:
      LiveSessionValidationService,

    private readonly _classroomNotifier:
      ILiveSessionClassroomNotifier,

    private readonly _settlementService:
      LiveSessionSettlementService,

    private readonly _logger: ILogger,
  ) { }

  // ============================================
  // EXECUTE END LIVE SESSION
  // ============================================

  async execute(
    liveSessionId: string,
    teacherId: string,
  ): Promise<LiveSessionResponseDTO> {
    // ============================================
    // END SESSION WITH CONCURRENCY PROTECTION
    // ============================================

    const endedSession =
      await this.endSessionWithRetry(
        liveSessionId,

        teacherId,
      );

    const normalizedSessionId =
      endedSession.liveSessionId ??
      liveSessionId.toLowerCase();

    // ============================================
    // CLOSE CLASSROOM AND FINALIZE ATTENDANCE
    // ============================================

    const classroomClosed =
      await this.closeClassroom(
        normalizedSessionId,
      );

    if (!classroomClosed) {
      // The session has already been completed
      // in the database. Do not report it as live
      // merely because classroom closure failed.

      return LiveSessionResponseMapper.toDTO(
        endedSession,
      );
    }

    // ============================================
    // ATTEMPT AUTOMATIC EARNINGS SETTLEMENT
    // ============================================

    const settledSession =
      await this.attemptSettlement(
        normalizedSessionId,

        endedSession,
      );

    // ============================================
    // RETURN LATEST SESSION STATE
    // ============================================

    return LiveSessionResponseMapper.toDTO(
      settledSession,
    );
  }

  // ============================================
  // END SESSION WITH BOUNDED RETRY
  // ============================================

  private async endSessionWithRetry(
    liveSessionId: string,
    teacherId: string,
  ): Promise<LiveSession> {
    for (
      let attempt = 1;
      attempt <=
      EndLiveSessionUseCase.MAX_END_ATTEMPTS;
      attempt++
    ) {
      // ============================================
      // RELOAD AND VALIDATE SESSION OWNERSHIP
      // ============================================

      const session =
        await this._validationService.getOwnedSession(
          liveSessionId,

          teacherId,
        );

      // ============================================
      // HANDLE REPEATED END REQUEST
      // ============================================

      if (
        session.status ===
        LiveSessionStatus.COMPLETED
      ) {
        return session;
      }

      // ============================================
      // VALIDATE SESSION STATUS
      // ============================================

      if (
        !this._statusPolicy.canEnd(
          session.status,
        )
      ) {
        throw new AppError(
          "Only ongoing live sessions can be ended",
          HttpStatusCode.CONFLICT,
        );
      }

      // ============================================
      // VALIDATE SESSION START TIME
      // ============================================

      if (
        !(session.startedAt instanceof Date) ||
        !Number.isFinite(
          session.startedAt.getTime(),
        ) ||
        session.startedAt.getTime() > Date.now()
      ) {
        throw new AppError(
          "Live session has an invalid start time",
          HttpStatusCode.CONFLICT,
        );
      }

      if (
        !(session.updatedAt instanceof Date) ||
        !Number.isFinite(
          session.updatedAt.getTime(),
        )
      ) {
        throw new AppError(
          "Live session has an invalid update time",
          HttpStatusCode.CONFLICT,
        );
      }

      // ============================================
      // ATTEMPT SESSION COMPLETION
      // ============================================

      const endedSession =
        await this._liveSessionRepository.end(
          liveSessionId,

          session.teacherId,

          session.updatedAt,
        );

      if (endedSession) {
        return endedSession;
      }

      // ============================================
      // HANDLE CONCURRENT SESSION UPDATE
      // ============================================

      this._logger.debug(
        "Retrying live session completion after concurrent update",
        {
          liveSessionId,

          teacherId,

          attempt,
        },
      );
    }

    // ============================================
    // CHECK WHETHER ANOTHER REQUEST COMPLETED IT
    // ============================================

    const latestSession =
      await this._validationService.getOwnedSession(
        liveSessionId,

        teacherId,
      );

    if (
      latestSession.status ===
      LiveSessionStatus.COMPLETED
    ) {
      return latestSession;
    }

    throw new AppError(
      "Live session could not be ended because its state has changed. Please try again.",
      HttpStatusCode.CONFLICT,
    );
  }

  // ============================================
  // CLOSE ACTIVE CLASSROOM
  // ============================================

  private async closeClassroom(
    liveSessionId: string,
  ): Promise<boolean> {
    try {
      await this._classroomNotifier
        .closeClassroom(
          liveSessionId,

          LiveSessionStatus.COMPLETED,
        );

      return true;
    } catch (error: unknown) {
      this._logger.error(
        "Failed to close completed live classroom",
        {
          liveSessionId,

          error:
            error instanceof Error
              ? error.message
              : "Unknown classroom closure error",
        },
      );

      return false;
    }
  }

  // ============================================
  // ATTEMPT FINANCIAL SETTLEMENT
  // ============================================

  private async attemptSettlement(
    liveSessionId: string,
    endedSession: LiveSession,
  ): Promise<LiveSession> {
    try {
      const result =
        await this._settlementService.settle(
          liveSessionId,
        );

      return result.liveSession;
    } catch (error: unknown) {
      // ============================================
      // PRESERVE SUCCESSFUL SESSION COMPLETION
      // ============================================

      this._logger.warn(
        "Live session ended but earnings settlement requires follow-up",
        {
          liveSessionId,

          teacherId:
            endedSession.teacherId,

          error:
            error instanceof Error
              ? error.message
              : "Unknown settlement error",
        },
      );

      // Session completion and financial
      // settlement are separate operations.
      //
      // A financial settlement failure must not
      // reverse successful session completion.

      return endedSession;
    }
  }
}