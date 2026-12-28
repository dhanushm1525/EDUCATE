import {
    Request,
    Response,
    NextFunction,
} from "express";

import { IDownloadCertificateUseCase } from "../../../application/interfaces/certificate/IDownloadCertificateUseCase";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class DownloadCertificateController {
    constructor(
        private readonly _useCase:
            IDownloadCertificateUseCase,
    ) { }

    async handle(
        req: Request,

        res: Response,

        next: NextFunction,
    ): Promise<void> {
        try {
            // ============================================
            // VALIDATE AUTHENTICATION
            // ============================================

            if (!req.user) {
                throw new AppError(
                    "Unauthorized",
                    HttpStatusCode.UNAUTHORIZED,
                );
            }

            const { verificationId } = req.params;

            if (
                typeof verificationId !== "string"
            ) {
                throw new AppError(
                    "Invalid certificate ID",
                    HttpStatusCode.BAD_REQUEST,
                );
            }

            // ============================================
            // GENERATE CERTIFICATE
            // ============================================

            const result =
                await this._useCase.execute(
                    req.user.userId,

                    verificationId,
                );

            // ============================================
            // RETURN PDF DOWNLOAD
            // ============================================

            res.setHeader(
                "Content-Type",
                "application/pdf",
            );

            res.setHeader(
                "Content-Disposition",
                `attachment; filename="${result.filename}"`,
            );

            res.setHeader(
                "Content-Length",
                result.buffer.length,
            );

            res.setHeader(
                "Cache-Control",
                "private, no-store",
            );

            res
                .status(HttpStatusCode.OK)
                .send(result.buffer);
        } catch (error) {
            next(error);
        }
    }
}