import { IReserveLiveSessionUseCase } from "../../interfaces/liveSession/IReserveLiveSessionUseCase";

import { ILiveSessionReservationTransaction } from "../../interfaces/services/ILiveSessionReservationTransaction";

import { IUserRepository } from "../../../domain/repositories/userRepositories/IUserRepository";

import { LiveSessionReservationDTO } from "../../dtos/liveSessions/LiveSessionReservationDTO";

import { LiveSessionReservationMapper } from "../../mappers/LiveSessionReservationMapper";

import { LiveSessionValidationService } from "../../services/LiveSessionValidationService";

import { UserRole } from "../../../shared/enums/UserRole";

import { UserStatus } from "../../../shared/enums/UserStatus";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class ReserveLiveSessionUseCase
    implements IReserveLiveSessionUseCase {

    constructor(

        private readonly _reservationTransaction:
            ILiveSessionReservationTransaction,

        private readonly _userRepository:
            IUserRepository,

        private readonly _validationService:
            LiveSessionValidationService,

    ) { }

    async execute(
        liveSessionId: string,
        userId: string,
    ): Promise<LiveSessionReservationDTO> {

        // ============================================
        // VALIDATE RESOURCE IDENTITIES
        // ============================================

        this._validationService.validateId(
            liveSessionId,
        );

        this._validationService.validateId(
            userId,
        );

        const normalizedUserId =
            userId.toLowerCase();

        // ============================================
        // VALIDATE LEARNER ACCOUNT
        // ============================================

        const user =
            await this._userRepository.findById(
                normalizedUserId,
            );

        if (!user) {

            throw new AppError(
                "User not found",
                HttpStatusCode.NOT_FOUND,
            );
        }

        if (user.status !== UserStatus.ACTIVE) {

            throw new AppError(
                "Your account is not active",
                HttpStatusCode.FORBIDDEN,
            );
        }

        if (
            user.role !== UserRole.STUDENT &&
            user.role !== UserRole.TEACHER
        ) {

            throw new AppError(
                "You are not authorized to book live sessions",
                HttpStatusCode.FORBIDDEN,
            );
        }

        if (!user.isVerified) {

            throw new AppError(
                "Please verify your account before booking",
                HttpStatusCode.FORBIDDEN,
            );
        }

        // ============================================
        // EXECUTE RESERVATION TRANSACTION
        // ============================================

        const result =
            await this._reservationTransaction.execute({
                liveSessionId:
                    liveSessionId.toLowerCase(),

                userId:
                    normalizedUserId,
            });

        // ============================================
        // MAP RESPONSE
        // ============================================

        return LiveSessionReservationMapper.toDTO(
            result,
        );
    }
}