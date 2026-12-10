import {
    Request,
    Response,
    NextFunction,
} from "express";

import { IGetTeacherWalletTransactionsUseCase } from "../../../application/interfaces/finance/IGetTeacherWalletTransactionsUseCase";

import { walletTransactionsQuerySchema } from "../../../shared/schema/finance/financeSchema";

import { AppError } from "../../../shared/errors/AppError";
import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";
import { AUTH_MESSAGES } from "../../../shared/messages/authMessages";

export class GetTeacherWalletTransactionsController {

    constructor(
        private readonly _getTeacherWalletTransactionsUseCase: IGetTeacherWalletTransactionsUseCase,
    ) { }

    async handle(
        req: Request,
        res: Response,
        next: NextFunction,
    ): Promise<void> {

        try {
            if (!req.user) {
                throw new AppError(
                    AUTH_MESSAGES.AUTHENTICATION_REQUIRED,
                    HttpStatusCode.UNAUTHORIZED,
                );
            }

            const input =
                walletTransactionsQuerySchema.parse(
                    req.query,
                );

            const result =
                await this._getTeacherWalletTransactionsUseCase
                    .execute(
                        req.user.userId,
                        input,
                    );

            res.setHeader(
                "Cache-Control",
                "private, no-store",
            );

            res.status(HttpStatusCode.OK).json({
                success: true,
                message: "Wallet transactions fetched successfully",
                data: result,
            });

        } catch (error) {
            next(error);
        }
    }
}