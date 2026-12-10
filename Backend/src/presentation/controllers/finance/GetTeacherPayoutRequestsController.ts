import {
    Request,
    Response,
    NextFunction,
} from "express";

import { IGetTeacherPayoutRequestsUseCase } from "../../../application/interfaces/finance/IGetTeacherPayoutRequestsUseCase";

import { teacherPayoutRequestsQuerySchema } from "../../../shared/schema/finance/financeSchema";

import { AppError } from "../../../shared/errors/AppError";
import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";
import { AUTH_MESSAGES } from "../../../shared/messages/authMessages";

export class GetTeacherPayoutRequestsController {

    constructor(
        private readonly _getTeacherPayoutRequestsUseCase:
            IGetTeacherPayoutRequestsUseCase,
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
                teacherPayoutRequestsQuerySchema.parse(
                    req.query,
                );

            const result =
                await this._getTeacherPayoutRequestsUseCase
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
                message: "Payout requests fetched successfully",
                data: result,
            });

        } catch (error) {
            next(error);
        }
    }
}