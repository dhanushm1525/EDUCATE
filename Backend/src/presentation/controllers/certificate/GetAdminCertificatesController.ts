import {
    Request,
    Response,
    NextFunction,
} from "express";

import { IGetAdminCertificatesUseCase } from "../../../application/interfaces/certificate/IGetAdminCertificatesUseCase";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

// ============================================
// ADMIN CERTIFICATE LIST CONTROLLER
// ============================================

export class GetAdminCertificatesController {
    constructor(
        private readonly _getAdminCertificatesUseCase:
            IGetAdminCertificatesUseCase,
    ) { }

    // ============================================
    // HANDLE REQUEST
    // ============================================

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

            // ============================================
            // READ QUERY PARAMETERS
            // ============================================

            const page = this.readNumber(
                req.query.page,

                "page",
            );

            const limit = this.readNumber(
                req.query.limit,

                "limit",
            );

            const search = this.readString(
                req.query.search,

                "search",
            );

            const status = this.readString(
                req.query.status,

                "status",
            );

            // ============================================
            // EXECUTE USE CASE
            // ============================================

            const result =
                await this._getAdminCertificatesUseCase.execute({
                    page,

                    limit,

                    search,

                    status,
                });

            // ============================================
            // SEND RESPONSE
            // ============================================

            res
                .status(HttpStatusCode.OK)
                .json({
                    success: true,

                    message:
                        "Certificates retrieved successfully",

                    data: result,
                });
        } catch (error) {
            next(error);
        }
    }

    // ============================================
    // READ STRING QUERY PARAMETER
    // ============================================

    private readString(
        value: unknown,

        field: string,
    ): string | undefined {
        if (value === undefined) {
            return undefined;
        }

        if (typeof value !== "string") {
            throw new AppError(
                `Invalid ${field} parameter`,

                HttpStatusCode.BAD_REQUEST,
            );
        }

        return value;
    }

    // ============================================
    // READ NUMERIC QUERY PARAMETER
    // ============================================

    private readNumber(
        value: unknown,

        field: string,
    ): number | undefined {
        const normalizedValue =
            this.readString(value, field);

        if (normalizedValue === undefined) {
            return undefined;
        }

        if (!/^\d+$/.test(normalizedValue)) {
            throw new AppError(
                `Invalid ${field} parameter`,

                HttpStatusCode.BAD_REQUEST,
            );
        }

        return Number(normalizedValue);
    }
}