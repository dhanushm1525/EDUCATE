import {
    Request,
    Response,
    NextFunction,
} from "express";

import { IGetTeacherFinanceSummaryUseCase } from "../../../application/interfaces/finance/IGetTeacherFinanceSummaryUseCase";

import { AppError } from "../../../shared/errors/AppError";
import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";
import { AUTH_MESSAGES } from "../../../shared/messages/authMessages";

export class GetTeacherFinanceSummaryController {

    constructor(
        private readonly _getTeacherFinanceSummaryUseCase:
            IGetTeacherFinanceSummaryUseCase,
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
                await this._getTeacherFinanceSummaryUseCase
                    .execute(req.user.userId);

            res.setHeader(
                "Cache-Control",
                "private, no-store",
            );

            res.status(HttpStatusCode.OK).json({
                success: true,
                message: "Financial summary fetched successfully",
                data: result,
            });

        } catch (error) {
            next(error);
        }
    }
}