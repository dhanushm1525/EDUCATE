import { randomUUID } from "node:crypto";

import { Certificate } from "../../domain/entities/Certificate";

import { ICertificateRepository } from "../../domain/repositories/certificateRepositories/ICertificateRepository";

import { IUserRepository } from "../../domain/repositories/userRepositories/IUserRepository";

import { IGetMyCourseProgressUseCase } from "../interfaces/courseProgress/IGetMyCourseProgressUseCase";

import { ILogger } from "../interfaces/services/ILogger";

export class CertificateIssuanceService {
    constructor(
        private readonly _certificateRepository:
            ICertificateRepository,

        private readonly _userRepository:
            IUserRepository,

        private readonly _courseProgressUseCase: Pick<
            IGetMyCourseProgressUseCase,
            "getForCourse"
        >,

        private readonly _logger:
            ILogger,
    ) { }

    // ============================================
    // ATTEMPT AUTOMATIC CERTIFICATE ISSUANCE
    // ============================================

    async tryIssueIfEligible(
        userId: string,

        courseId: string,
    ): Promise<void> {
        try {
            await this.issueIfEligible(
                userId,

                courseId,
            );
        } catch (error: unknown) {
            // Do not invalidate an already completed
            // lesson or assignment when issuance fails.

            this._logger.error(
                "Certificate issuance requires follow-up",
                {
                    userId,

                    courseId,

                    error:
                        error instanceof Error
                            ? error.message
                            : "Unknown certificate issuance error",
                },
            );
        }
    }

    // ============================================
    // ISSUE CERTIFICATE IF ELIGIBLE
    // ============================================

    async issueIfEligible(
        userId: string,

        courseId: string,
    ): Promise<Certificate | null> {
        // ============================================
        // VALIDATE IDENTIFIERS
        // ============================================

        const objectIdPattern =
            /^[a-f\d]{24}$/i;

        if (
            typeof userId !== "string" ||
            !objectIdPattern.test(userId) ||
            typeof courseId !== "string" ||
            !objectIdPattern.test(courseId)
        ) {
            throw new Error(
                "Invalid certificate user or course identity",
            );
        }

        userId = userId.toLowerCase();

        courseId = courseId.toLowerCase();

        // ============================================
        // PREVENT DUPLICATE CERTIFICATE ISSUANCE
        // ============================================

        const existingCertificate =
            await this._certificateRepository.findByUserAndCourse(
                userId,

                courseId,
            );

        if (existingCertificate) {
            return existingCertificate;
        }

        // ============================================
        // CHECK COURSE COMPLETION
        // ============================================

        const progress =
            await this._courseProgressUseCase.getForCourse(
                userId,

                courseId,
            );

        if (
            !progress ||
            !progress.isCompleted ||
            progress.totalLessons <= 0
        ) {
            return null;
        }

        // ============================================
        // FIND CERTIFICATE RECIPIENT
        // ============================================

        const user =
            await this._userRepository.findById(
                userId,
            );

        if (!user) {
            throw new Error(
                "Certificate recipient not found",
            );
        }

        // ============================================
        // PREPARE CERTIFICATE DETAILS
        // ============================================

        const learnerName =
            `${user.firstName.trim()} ${user.lastName.trim()}`.trim();

        const courseTitle =
            progress.courseTitle.trim();

        if (!learnerName || !courseTitle) {
            throw new Error(
                "Certificate details are incomplete",
            );
        }

        const now = new Date();

        // ============================================
        // ISSUE CERTIFICATE
        // ============================================

        return this._certificateRepository.createIfAbsent({
            verificationId:
                randomUUID(),

            userId,

            courseId,

            learnerName,

            courseTitle,

            issuedAt:
                now,

            createdAt:
                now,

            updatedAt:
                now,
        });
    }
}