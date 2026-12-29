import {
    IGetAdminCertificatesUseCase,
    GetAdminCertificatesInput,
    GetAdminCertificatesResult,
    AdminCertificateDTO,
} from "../../interfaces/certificate/IGetAdminCertificatesUseCase";

import { ICertificateRepository } from "../../../domain/repositories/certificateRepositories/ICertificateRepository";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

// ============================================
// ADMIN CERTIFICATE LIST USE CASE
// ============================================

export class GetAdminCertificatesUseCase
    implements IGetAdminCertificatesUseCase {
    constructor(
        private readonly _certificateRepository:
            ICertificateRepository,
    ) { }

    // ============================================
    // GET ADMIN CERTIFICATES
    // ============================================

    async execute(
        input: GetAdminCertificatesInput,
    ): Promise<GetAdminCertificatesResult> {
        const page = input.page ?? 1;

        const limit = input.limit ?? 10;

        const search = input.search?.trim();

        // ============================================
        // VALIDATE PAGINATION
        // ============================================

        if (
            !Number.isSafeInteger(page) ||
            page < 1 ||
            page > 100_000
        ) {
            throw new AppError(
                "Invalid page number",

                HttpStatusCode.BAD_REQUEST,
            );
        }

        if (
            !Number.isSafeInteger(limit) ||
            limit < 1 ||
            limit > 50
        ) {
            throw new AppError(
                "Limit must be between 1 and 50",

                HttpStatusCode.BAD_REQUEST,
            );
        }

        // ============================================
        // VALIDATE SEARCH
        // ============================================

        if (search && search.length > 100) {
            throw new AppError(
                "Search must not exceed 100 characters",

                HttpStatusCode.BAD_REQUEST,
            );
        }

        // ============================================
        // VALIDATE CERTIFICATE STATUS
        // ============================================

        let status:
            | "valid"
            | "revoked"
            | undefined;

        if (
            input.status !== undefined &&
            input.status !== "all"
        ) {
            if (
                input.status !== "valid" &&
                input.status !== "revoked"
            ) {
                throw new AppError(
                    "Invalid certificate status",

                    HttpStatusCode.BAD_REQUEST,
                );
            }

            status = input.status;
        }

        // ============================================
        // FETCH CERTIFICATES
        // ============================================

        const result =
            await this._certificateRepository.findAll({
                page,

                limit,

                search,

                status,
            });

        // ============================================
        // MAP TO ADMIN RESPONSE
        // ============================================

        const certificates =
            result.certificates.map(
                (certificate): AdminCertificateDTO => ({
                    verificationId:
                        certificate.verificationId,

                    learnerName:
                        certificate.learnerName,

                    courseTitle:
                        certificate.courseTitle,

                    status: certificate.revokedAt
                        ? "revoked"
                        : "valid",

                    issuedAt:
                        certificate.issuedAt,

                    revokedAt:
                        certificate.revokedAt,

                    revocationReason:
                        certificate.revocationReason,
                }),
            );

        // ============================================
        // RETURN PAGINATED RESULT
        // ============================================

        return {
            certificates,

            pagination: {
                page,

                limit,

                total: result.total,

                totalPages: Math.ceil(
                    result.total / limit,
                ),
            },
        };
    }
}