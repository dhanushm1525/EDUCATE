import {
    Request,
    Response,
    NextFunction,
} from "express";

import { IVerifyCertificateUseCase } from "../../../application/interfaces/certificate/IVerifyCertificateUseCase";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class VerifyCertificateController {
    constructor(
        private readonly _useCase:
            IVerifyCertificateUseCase,
    ) { }

    async handle(
        req: Request,
        res: Response,
        next: NextFunction,
    ): Promise<void> {
        try {
            const { verificationId } = req.params;

            if (typeof verificationId !== "string") {
                throw new AppError(
                    "Invalid certificate verification ID",
                    HttpStatusCode.BAD_REQUEST,
                );
            }

            const certificate =
                await this._useCase.execute(
                    verificationId,
                );

            res.setHeader(
                "Cache-Control",
                "no-store",
            );

            res.status(HttpStatusCode.OK).json({
                success: true,

                message:
                    certificate.status === "valid"
                        ? "Certificate verified successfully"
                        : "This certificate has been revoked",

                data:
                    certificate,
            });
        } catch (error) {
            next(error);
        }
    }
}