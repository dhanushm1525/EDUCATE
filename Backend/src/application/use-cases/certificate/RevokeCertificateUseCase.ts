import {
    IRevokeCertificateUseCase,
    RevokeCertificateInput,
    RevokeCertificateResult,
} from "../../interfaces/certificate/IRevokeCertificateUseCase";

import { ICertificateRepository } from "../../../domain/repositories/certificateRepositories/ICertificateRepository";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class RevokeCertificateUseCase
    implements IRevokeCertificateUseCase {
    constructor(
        private readonly _certificateRepository:
            ICertificateRepository,
    ) { }

    // ============================================
    // REVOKE CERTIFICATE
    // ============================================

    async execute(
        input: RevokeCertificateInput,
    ): Promise<RevokeCertificateResult> {
        const {
            verificationId,

            adminId,

            reason,
        } = input;

        // ============================================
        // VALIDATE IDENTIFIERS
        // ============================================

        const objectIdPattern =
            /^[a-f\d]{24}$/i;

        const uuidPattern =
            /^[a-f\d]{8}-[a-f\d]{4}-4[a-f\d]{3}-[89ab][a-f\d]{3}-[a-f\d]{12}$/i;

        if (
            typeof adminId !== "string" ||
            !objectIdPattern.test(adminId) ||
            typeof verificationId !== "string" ||
            !uuidPattern.test(verificationId)
        ) {
            throw new AppError(
                "Invalid certificate or administrator identity",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        // ============================================
        // VALIDATE REVOCATION REASON
        // ============================================

        if (
            typeof reason !== "string" ||
            !reason.trim() ||
            reason.trim().length > 500
        ) {
            throw new AppError(
                "A revocation reason of up to 500 characters is required",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        const normalizedVerificationId =
            verificationId.toLowerCase();

        // ============================================
        // FIND EXISTING CERTIFICATE
        // ============================================

        const certificate =
            await this._certificateRepository.findByVerificationId(
                normalizedVerificationId,
            );

        if (!certificate) {
            throw new AppError(
                "Certificate not found",
                HttpStatusCode.NOT_FOUND,
            );
        }

        // ============================================
        // HANDLE ALREADY REVOKED CERTIFICATE
        // ============================================

        if (certificate.revokedAt) {
            return {
                verificationId:
                    certificate.verificationId,

                status: "revoked",

                revokedAt:
                    certificate.revokedAt,

                alreadyRevoked: true,
            };
        }

        // ============================================
        // ATOMIC CERTIFICATE REVOCATION
        // ============================================

        const revokedCertificate =
            await this._certificateRepository.revoke(
                normalizedVerificationId,

                adminId.toLowerCase(),

                reason.trim(),

                new Date(),
            );

        if (revokedCertificate?.revokedAt) {
            return {
                verificationId:
                    revokedCertificate.verificationId,

                status: "revoked",

                revokedAt:
                    revokedCertificate.revokedAt,

                alreadyRevoked: false,
            };
        }

        // ============================================
        // HANDLE CONCURRENT REVOCATION
        // ============================================

        const latestCertificate =
            await this._certificateRepository.findByVerificationId(
                normalizedVerificationId,
            );

        if (latestCertificate?.revokedAt) {
            return {
                verificationId:
                    latestCertificate.verificationId,

                status: "revoked",

                revokedAt:
                    latestCertificate.revokedAt,

                alreadyRevoked: true,
            };
        }

        throw new AppError(
            "Unable to revoke certificate",
            HttpStatusCode.CONFLICT,
        );
    }
}