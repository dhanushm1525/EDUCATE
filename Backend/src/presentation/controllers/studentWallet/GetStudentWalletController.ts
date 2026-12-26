import {
    Request,
    Response,
    NextFunction,
} from "express";

import { IGetStudentWalletUseCase } from "../../../application/interfaces/studentWallet/IGetStudentWalletUseCase";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

import { AUTH_MESSAGES } from "../../../shared/messages/authMessages";

export class GetStudentWalletController {
    constructor(
        private readonly _getStudentWalletUseCase:
            IGetStudentWalletUseCase,
    ) { }

    // ============================================
    // HANDLE GET STUDENT WALLET REQUEST
    // ============================================

    async handle(
        req: Request,

        res: Response,

        next: NextFunction,
    ): Promise<void> {
        try {
            // ============================================
            // VERIFY AUTHENTICATED USER
            // ============================================

            if (!req.user) {
                throw new AppError(
                    AUTH_MESSAGES.AUTHENTICATION_REQUIRED,

                    HttpStatusCode.UNAUTHORIZED,
                );
            }

            // ============================================
            // EXECUTE USE CASE
            // ============================================

            const result =
                await this._getStudentWalletUseCase.execute(
                    req.user.userId,
                );

            // ============================================
            // PREVENT CACHING FINANCIAL DATA
            // ============================================

            res.setHeader(
                "Cache-Control",
                "private, no-store",
            );

            // ============================================
            // RETURN SUCCESS RESPONSE
            // ============================================

            res.status(HttpStatusCode.OK).json({
                success: true,

                message:
                    "Student wallet fetched successfully",

                data: result,
            });
        } catch (error: unknown) {
            next(error);
        }
    }
}