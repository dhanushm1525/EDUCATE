import {
    Request,
    Response,
    NextFunction,
} from "express";

import { IGetStudentWalletTransactionsUseCase } from "../../../application/interfaces/studentWallet/IGetStudentWalletTransactionsUseCase";

import { getStudentWalletTransactionsQuerySchema } from "../../../shared/schema/studentWallet/studentWalletSchema";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

import { AUTH_MESSAGES } from "../../../shared/messages/authMessages";

export class GetStudentWalletTransactionsController {
    constructor(
        private readonly _getStudentWalletTransactionsUseCase:
            IGetStudentWalletTransactionsUseCase,
    ) { }

    // ============================================
    // HANDLE GET WALLET TRANSACTIONS REQUEST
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
            // PARSE AND VALIDATE QUERY PARAMETERS
            // ============================================

            const query =
                getStudentWalletTransactionsQuerySchema.parse(
                    req.query,
                );

            // ============================================
            // EXECUTE USE CASE
            // ============================================

            const result =
                await this._getStudentWalletTransactionsUseCase.execute(
                    {
                        userId: req.user.userId,

                        type: query.type,

                        fromDate: query.fromDate,

                        toDate: query.toDate,

                        page: query.page,

                        limit: query.limit,
                    },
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
                    "Student wallet transactions fetched successfully",

                data: result,
            });
        } catch (error: unknown) {
            next(error);
        }
    }
}