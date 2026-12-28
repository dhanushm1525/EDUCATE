import {
    IVerifyCertificateUseCase,
    CertificateVerificationDTO,
} from "../../interfaces/certificate/IVerifyCertificateUseCase";

import { ICertificateRepository } from "../../../domain/repositories/certificateRepositories/ICertificateRepository";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class VerifyCertificateUseCase
    implements IVerifyCertificateUseCase {
    constructor(
        private readonly _certificateRepository:
            ICertificateRepository,
    ) { }

    // ============================================
    // VERIFY CERTIFICATE
    // ============================================

    async execute(
        verificationId: string,
    ): Promise<CertificateVerificationDTO> {
        // ============================================
        // VALIDATE VERIFICATION ID
        // ============================================

        const uuidPattern =
            /^[a-f\d]{8}-[a-f\d]{4}-4[a-f\d]{3}-[89ab][a-f\d]{3}-[a-f\d]{12}$/i;

        if (
            typeof verificationId !== "string" ||
            !uuidPattern.test(verificationId)
        ) {
            throw new AppError(
                "Invalid certificate verification ID",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        // ============================================
        // FIND CERTIFICATE
        // ============================================

        const certificate =
            await this._certificateRepository.findByVerificationId(
                verificationId.toLowerCase(),
            );

        if (!certificate) {
            throw new AppError(
                "Certificate not found",
                HttpStatusCode.NOT_FOUND,
            );
        }

        // ============================================
        // RETURN PUBLIC CERTIFICATE DETAILS
        // ============================================

        return {
            verificationId:
                certificate.verificationId,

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
        };
    }
}