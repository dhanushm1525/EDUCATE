import {
    Request,
    Response,
    NextFunction,
} from "express";

import { IGetAdminFinanceSummaryUseCase } from "../../../application/interfaces/finance/IGetAdminFinanceSummaryUseCase";

import { AppError } from "../../../shared/errors/AppError";
import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";
import { AUTH_MESSAGES } from "../../../shared/messages/authMessages";

export class GetAdminFinanceSummaryController {

    constructor(
        private readonly _getAdminFinanceSummaryUseCase:
            IGetAdminFinanceSummaryUseCase,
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

            const result =
                await this._getAdminFinanceSummaryUseCase
                    .execute();

            res.setHeader(
                "Cache-Control",
                "private, no-store",
            );

            res.status(HttpStatusCode.OK).json({
                success: true,
                message: "Platform financial summary fetched successfully",
                data: result,
            });

        } catch (error) {
            next(error);
        }
    }
}