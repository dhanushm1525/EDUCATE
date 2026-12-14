import { IGetLiveSessionClassroomAccessUseCase } from "../../interfaces/liveSession/IGetLiveSessionClassroomAccessUseCase";

import { ILiveSessionRepository } from "../../../domain/repositories/liveSessionRepositories/ILiveSessionRepository";

import { ILiveSessionBookingRepository } from "../../../domain/repositories/liveSessionRepositories/ILiveSessionBookingRepository";

import { IUserRepository } from "../../../domain/repositories/userRepositories/IUserRepository";

import { IPaymentRepository } from "../../../domain/repositories/paymentRepositories/IPaymentRepository";

import { ILiveSessionStatusPolicy } from "../../../domain/policies/LiveSessionStatusPolicy";

import { LiveSessionBookingPolicy } from "../../../domain/policies/LiveSessionBookingPolicy";

import { LiveSessionValidationService } from "../../services/LiveSessionValidationService";

import {
  LiveSessionClassroomAccessDTO,
  LiveSessionClassroomRole,
} from "../../dtos/liveSessions/LiveSessionClassroomAccessDTO";

import { LiveSessionStatus } from "../../../shared/enums/LiveSessionStatus";

import { UserRole } from "../../../shared/enums/UserRole";

import { UserStatus } from "../../../shared/enums/UserStatus";

import { PaymentStatus } from "../../../domain/entities/Payment";

import { RevenueSourceType } from "../../../shared/enums/RevenueSourceType";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class GetLiveSessionClassroomAccessUseCase
  implements IGetLiveSessionClassroomAccessUseCase
{
  constructor(
    private readonly _liveSessionRepository: ILiveSessionRepository,

    private readonly _bookingRepository: ILiveSessionBookingRepository,

    private readonly _userRepository: IUserRepository,

    private readonly _paymentRepository: IPaymentRepository,

    private readonly _statusPolicy: ILiveSessionStatusPolicy,

    private readonly _validationService: LiveSessionValidationService,
  ) {}

  async execute(
    liveSessionId: string,
    userId: string,
  ): Promise<LiveSessionClassroomAccessDTO> {
    // ============================================
    // VALIDATE RESOURCE IDENTITIES
    // ============================================

    this._validationService.validateId(liveSessionId);

    this._validationService.validateId(userId);

    const normalizedSessionId = liveSessionId.toLowerCase();

    const normalizedUserId = userId.toLowerCase();

    // ============================================
    // VALIDATE USER ACCOUNT
    // ============================================

    const user = await this._userRepository.findById(
      normalizedUserId,
    );

    if (!user || !user.id) {
      throw new AppError(
        "User account not found",
        HttpStatusCode.UNAUTHORIZED,
      );
    }

    if (user.status !== UserStatus.ACTIVE) {
      throw new AppError(
        "Your account is not active",
        HttpStatusCode.FORBIDDEN,
      );
    }

    if (!user.isVerified) {
      throw new AppError(
        "Please verify your account before joining",
        HttpStatusCode.FORBIDDEN,
      );
    }

    if (
      user.role !== UserRole.STUDENT &&
      user.role !== UserRole.TEACHER
    ) {
      throw new AppError(
        "You are not authorized to join live sessions",
        HttpStatusCode.FORBIDDEN,
      );
    }

    // ============================================
    // FIND LIVE SESSION
    // ============================================

    const session =
      await this._liveSessionRepository.findById(
        normalizedSessionId,
      );

    if (!session || !session.liveSessionId) {
      throw new AppError(
        "Live session not found",
        HttpStatusCode.NOT_FOUND,
      );
    }

    // ============================================
    // VALIDATE CLASSROOM STATUS
    // ============================================

    if (!this._statusPolicy.canJoin(session.status)) {
      throw new AppError(
        "This classroom is not currently live",
        HttpStatusCode.CONFLICT,
      );
    }

    if (
      !session.startedAt ||
      !Number.isFinite(session.startedAt.getTime()) ||
      session.startedAt.getTime() > Date.now() ||
      session.endedAt
    ) {
      throw new AppError(
        "Invalid live session lifecycle state",
        HttpStatusCode.CONFLICT,
      );
    }

    // ============================================
    // DETERMINE CLASSROOM ROLE
    // ============================================

    let classroomRole: LiveSessionClassroomRole;

    let bookingId: string | null = null;

    if (session.teacherId === normalizedUserId) {
      if (user.role !== UserRole.TEACHER) {
        throw new AppError(
          "Only authorized teachers can host the classroom",
          HttpStatusCode.FORBIDDEN,
        );
      }

      classroomRole = "host";
    } else {
      classroomRole = "participant";

      bookingId = await this.validateParticipantAccess(
        normalizedSessionId,

        normalizedUserId,
      );
    }

    // ============================================
    // RECHECK LIVE SESSION STATUS
    // ============================================

    const currentSession =
      await this._liveSessionRepository.findById(
        normalizedSessionId,
      );

    if (
      !currentSession ||
      !this._statusPolicy.canJoin(currentSession.status) ||
      currentSession.endedAt
    ) {
      throw new AppError(
        "This classroom is no longer live",
        HttpStatusCode.CONFLICT,
      );
    }

    // ============================================
    // RETURN AUTHORIZED CLASSROOM ACCESS
    // ============================================

    return {
      liveSessionId: normalizedSessionId,

      roomId: `live-session:${normalizedSessionId}`,

      title: session.title,

      userId: normalizedUserId,

      teacherId: session.teacherId,

      displayName:
        `${user.firstName} ${user.lastName}`.trim(),

      classroomRole,

      bookingId,

      status: LiveSessionStatus.LIVE,

      startedAt: session.startedAt.toISOString(),
    };
  }

  // ============================================
  // VALIDATE PAID PARTICIPANT ACCESS
  // ============================================

  private async validateParticipantAccess(
    liveSessionId: string,
    userId: string,
  ): Promise<string> {
    const booking =
      await this._bookingRepository.findBySessionAndUser(
        liveSessionId,

        userId,
      );

    if (
      !booking ||
      !booking.bookingId ||
      !booking.paymentId ||
      !booking.bookedAt ||
      booking.liveSessionId !== liveSessionId ||
      booking.userId !== userId ||
      booking.cancelledAt ||
      booking.refundedAt ||
      !LiveSessionBookingPolicy.hasConfirmedBooking(booking)
    ) {
      throw new AppError(
        "A confirmed booking is required to join this classroom",
        HttpStatusCode.FORBIDDEN,
      );
    }

    // ============================================
    // VALIDATE ASSOCIATED PAYMENT
    // ============================================

    const payment =
      await this._paymentRepository.findById(
        booking.paymentId,
      );

    if (
      !payment ||
      payment.paymentId !== booking.paymentId ||
      payment.sourceType !== RevenueSourceType.LIVE_CLASS ||
      payment.status !== PaymentStatus.PAID ||
      payment.userId !== userId ||
      payment.sourceId !== liveSessionId ||
      payment.liveSessionId !== liveSessionId ||
      payment.bookingId !== booking.bookingId ||
      payment.reservationAttemptId !==
        booking.reservationAttemptId ||
      payment.amount !== booking.amount ||
      payment.currency !== booking.currency ||
      !payment.razorpayPaymentId ||
      !payment.paidAt
    ) {
      throw new AppError(
        "A valid paid booking is required to join this classroom",
        HttpStatusCode.FORBIDDEN,
      );
    }

    return booking.bookingId;
  }
}