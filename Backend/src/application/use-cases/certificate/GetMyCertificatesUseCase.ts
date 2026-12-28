import {
    IGetMyCertificatesUseCase,
    MyCertificateDTO,
} from "../../interfaces/certificate/IGetMyCertificatesUseCase";

import { ICertificateRepository } from "../../../domain/repositories/certificateRepositories/ICertificateRepository";

import { IGetMyCourseProgressUseCase } from "../../interfaces/courseProgress/IGetMyCourseProgressUseCase";

import { CertificateIssuanceService } from "../../services/CertificateIssuanceService";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class GetMyCertificatesUseCase
    implements IGetMyCertificatesUseCase {
    constructor(
        private readonly _certificateRepository:
            ICertificateRepository,

        private readonly _courseProgressUseCase: Pick<
            IGetMyCourseProgressUseCase,
            "execute"
        >,

        private readonly _certificateIssuanceService: Pick<
            CertificateIssuanceService,
            "tryIssueIfEligible"
        >,
    ) { }

    // ============================================
    // GET LEARNER CERTIFICATES
    // ============================================

    async execute(
        userId: string,
    ): Promise<MyCertificateDTO[]> {
        // ============================================
        // VALIDATE USER ID
        // ============================================

        if (!/^[a-f\d]{24}$/i.test(userId)) {
            throw new AppError(
                "Invalid user identity",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        userId = userId.toLowerCase();

        // ============================================
        // FIND EXISTING CERTIFICATES
        // ============================================

        let certificates =
            await this._certificateRepository.findByUserId(
                userId,
            );

        const certifiedCourseIds = new Set(
            certificates.map(
                (certificate) => certificate.courseId,
            ),
        );

        // ============================================
        // FIND ELIGIBLE COMPLETED COURSES
        // ============================================

        const courses =
            await this._courseProgressUseCase.execute(
                userId,
            );

        const eligibleCourses = courses.filter(
            (course) =>
                course.isCompleted &&
                course.totalLessons > 0 &&
                !certifiedCourseIds.has(course.courseId),
        );

        // ============================================
        // RECOVER MISSING CERTIFICATES
        // ============================================

        for (const course of eligibleCourses) {
            await this._certificateIssuanceService.tryIssueIfEligible(
                userId,

                course.courseId,
            );
        }

        // Reload only if certificate issuance
        // was attempted.

        if (eligibleCourses.length > 0) {
            certificates =
                await this._certificateRepository.findByUserId(
                    userId,
                );
        }

        // ============================================
        // RETURN CERTIFICATE RESPONSE
        // ============================================

        return certificates.map(
            (certificate): MyCertificateDTO => ({
                verificationId:
                    certificate.verificationId,

                courseId:
                    certificate.courseId,

                learnerName:
                    certificate.learnerName,

                courseTitle:
                    certificate.courseTitle,

                issuedAt:
                    certificate.issuedAt,

                status:
                    certificate.revokedAt
                        ? "revoked"
                        : "valid",

                ...(certificate.revokedAt
                    ? {
                        revokedAt:
                            certificate.revokedAt,
                    }
                    : {}),
            }),
        );
    }
}