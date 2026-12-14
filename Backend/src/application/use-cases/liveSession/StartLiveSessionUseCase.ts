import { IStartLiveSessionUseCase } from "../../interfaces/liveSession/IStartLiveSessionUseCase";

import { ILiveSessionRepository } from "../../../domain/repositories/liveSessionRepositories/ILiveSessionRepository";

import { ILiveSessionStatusPolicy } from "../../../domain/policies/LiveSessionStatusPolicy";

import { LiveSessionValidationService } from "../../services/LiveSessionValidationService";

import { LiveSessionResponseDTO } from "../../dtos/liveSessions/LiveSessionResponseDTO";

import { LiveSessionResponseMapper } from "../../mappers/LiveSessionResponseMapper";

import { LiveSessionStatus } from "../../../shared/enums/LiveSessionStatus";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class StartLiveSessionUseCase
  implements IStartLiveSessionUseCase
{
  constructor(
    private readonly _liveSessionRepository: ILiveSessionRepository,

    private readonly _statusPolicy: ILiveSessionStatusPolicy,

    private readonly _validationService: LiveSessionValidationService,
  ) {}

  async execute(
    liveSessionId: string,
    teacherId: string,
  ): Promise<LiveSessionResponseDTO> {
    // ============================================
    // VALIDATE SESSION OWNERSHIP
    // ============================================

    const session =
      await this._validationService.getOwnedSession(
        liveSessionId,
        teacherId,
      );

    // ============================================
    // HANDLE REPEATED START REQUEST
    // ============================================

    if (
      session.status === LiveSessionStatus.LIVE &&
      session.startedAt &&
      !session.endedAt
    ) {
      return LiveSessionResponseMapper.toDTO(session);
    }

    // ============================================
    // VALIDATE SESSION STATUS
    // ============================================

    if (!this._statusPolicy.canStart(session.status)) {
      throw new AppError(
        "Only scheduled live sessions can be started",
        HttpStatusCode.CONFLICT,
      );
    }

    // ============================================
    // VALIDATE SCHEDULED TIME
    // ============================================

    const now = new Date();

    if (
      now.getTime() < session.scheduledStartAt.getTime() ||
      now.getTime() >= session.scheduledEndAt.getTime()
    ) {
      throw new AppError(
        "Session can only be started during its scheduled time",
        HttpStatusCode.CONFLICT,
      );
    }

    // ============================================
    // START SESSION
    // ============================================

    const startedSession =
      await this._liveSessionRepository.start(
        liveSessionId,

        session.teacherId,

        session.updatedAt,
      );

    if (!startedSession) {
      throw new AppError(
        "Live session could not be started because its state has changed",
        HttpStatusCode.CONFLICT,
      );
    }

    // ============================================
    // MAP RESPONSE
    // ============================================

    return LiveSessionResponseMapper.toDTO(startedSession);
  }
}