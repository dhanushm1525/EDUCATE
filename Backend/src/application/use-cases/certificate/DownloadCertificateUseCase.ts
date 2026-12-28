import {
    IDownloadCertificateUseCase,
    DownloadCertificateResult,
} from "../../interfaces/certificate/IDownloadCertificateUseCase";

import { ICertificateRepository } from "../../../domain/repositories/certificateRepositories/ICertificateRepository";

import { ICertificatePdfGenerator } from "../../interfaces/services/ICertificatePdfGenerator";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class DownloadCertificateUseCase
    implements IDownloadCertificateUseCase {
    constructor(
        private readonly _certificateRepository:
            ICertificateRepository,

        private readonly _pdfGenerator:
            ICertificatePdfGenerator,
    ) { }

    // ============================================
    // DOWNLOAD CERTIFICATE
    // ============================================

    async execute(
        userId: string,

        verificationId: string,
    ): Promise<DownloadCertificateResult> {
        // ============================================
        // VALIDATE IDENTIFIERS
        // ============================================

        const objectIdPattern =
            /^[a-f\d]{24}$/i;

        const uuidPattern =
            /^[a-f\d]{8}-[a-f\d]{4}-4[a-f\d]{3}-[89ab][a-f\d]{3}-[a-f\d]{12}$/i;

        if (
            !objectIdPattern.test(userId) ||
            !uuidPattern.test(verificationId)
        ) {
            throw new AppError(
                "Invalid certificate identity",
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

        // ============================================
        // VALIDATE CERTIFICATE OWNERSHIP
        // ============================================

        if (
            !certificate ||
            certificate.userId !== userId.toLowerCase()
        ) {
            throw new AppError(
                "Certificate not found",
                HttpStatusCode.NOT_FOUND,
            );
        }

        // ============================================
        // PREVENT REVOKED CERTIFICATE DOWNLOAD
        // ============================================

        if (certificate.revokedAt) {
            throw new AppError(
                "This certificate has been revoked",
                HttpStatusCode.CONFLICT,
            );
        }

        // ============================================
        // GENERATE CERTIFICATE PDF
        // ============================================

        const buffer =
            await this._pdfGenerator.generate(
                certificate,
            );

        return {
            filename:
                `educate-certificate-${certificate.verificationId}.pdf`,

            buffer,
        };
    }
}