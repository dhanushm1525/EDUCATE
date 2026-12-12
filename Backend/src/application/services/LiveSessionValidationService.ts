import { LiveSession } from "../../domain/entities/LiveSession";

import { ICategoryRepository } from "../../domain/repositories/courseRepositories/ICategoryRepository";

import { ILiveSessionRepository } from "../../domain/repositories/liveSessionRepositories/ILiveSessionRepository";

import { LiveSessionPolicy } from "../../domain/policies/LiveSessionPolicy";

import { AppError } from "../../shared/errors/AppError";

import { HttpStatusCode } from "../../shared/enums/HttpStatusCode";

import { CategoryStatus } from "../../shared/enums/CategoryStatus";

export class LiveSessionValidationService {
    constructor(
        private readonly _liveSessionRepository:
            ILiveSessionRepository,

        private readonly _categoryRepository:
            ICategoryRepository,
    ) { }

    async isCategoryActive(
        categoryId: string,
    ): Promise<boolean> {

        this.validateId(categoryId);

        const category =
            await this._categoryRepository.findById(
                categoryId,
            );

        return (
            category !== null &&

            category.status ===
            CategoryStatus.ACTIVE
        );
    }

    async validateCategory(
        categoryId: string,
    ): Promise<void> {

        this.validateId(categoryId);

        const category =
            await this._categoryRepository.findById(
                categoryId,
            );

        if (!category) {

            throw new AppError(
                "Category not found",
                HttpStatusCode.NOT_FOUND,
            );
        }

        if (
            category.status !==
            CategoryStatus.ACTIVE
        ) {

            throw new AppError(
                "Selected category is not active",
                HttpStatusCode.BAD_REQUEST,
            );
        }
    }

    async getOwnedSession(
        liveSessionId: string,
        teacherId: string,
    ): Promise<LiveSession> {
        this.validateId(liveSessionId);

        this.validateId(teacherId);

        const session =
            await this._liveSessionRepository.findById(
                liveSessionId,
            );

        if (!session) {
            throw new AppError(
                "Live session not found",
                HttpStatusCode.NOT_FOUND,
            );
        }

        if (session.teacherId !== teacherId.toLowerCase()) {
            throw new AppError(
                "You are not authorized to access this live session",
                HttpStatusCode.FORBIDDEN,
            );
        }

        return session;
    }

    validateSession(
        session: LiveSession,
        now: Date = new Date(),
    ): void {
        this.executeDomainValidation(() => {
            LiveSessionPolicy.validateForScheduling(
                session,
                now,
            );
        });
    }

    calculateScheduledEnd(
        scheduledStartAt: Date,
        durationMinutes: number,
        now: Date = new Date(),
    ): Date {
        return this.executeDomainValidation(() =>
            LiveSessionPolicy.validateSchedule(
                scheduledStartAt,
                durationMinutes,
                now,
            ),
        );
    }

    async validateNoScheduleConflict(
        teacherId: string,
        scheduledStartAt: Date,
        scheduledEndAt: Date,
        excludeSessionId?: string,
    ): Promise<void> {
        const overlappingSession =
            await this._liveSessionRepository
                .findOverlappingSession(
                    teacherId,
                    scheduledStartAt,
                    scheduledEndAt,
                    excludeSessionId,
                );

        if (overlappingSession) {
            throw new AppError(
                "Another live session overlaps with the selected schedule",
                HttpStatusCode.CONFLICT,
            );
        }
    }

    validatePagination(
        page: number,
        limit: number,
    ): void {
        if (
            !Number.isSafeInteger(page) ||
            page < 1 ||
            !Number.isSafeInteger(limit) ||
            limit < 1 ||
            limit > 50 ||
            !Number.isSafeInteger((page - 1) * limit)
        ) {
            throw new AppError(
                "Invalid pagination parameters",
                HttpStatusCode.BAD_REQUEST,
            );
        }
    }

    validateId(id: string): void {
        if (
            typeof id !== "string" ||
            !/^[a-fA-F0-9]{24}$/.test(id)
        ) {
            throw new AppError(
                "Invalid resource ID",
                HttpStatusCode.BAD_REQUEST,
            );
        }
    }

    parseDate(value: string): Date {
        const date = new Date(value);

        if (!Number.isFinite(date.getTime())) {
            throw new AppError(
                "Invalid date",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        return date;
    }

    private executeDomainValidation<T>(
        operation: () => T,
    ): T {
        try {
            return operation();
        } catch (error: unknown) {
            if (error instanceof Error) {
                throw new AppError(
                    error.message,
                    HttpStatusCode.BAD_REQUEST,
                );
            }

            throw error;
        }
    }
}