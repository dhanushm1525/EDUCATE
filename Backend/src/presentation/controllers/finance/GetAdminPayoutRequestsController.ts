import {
    Request,
    Response,
    NextFunction,
} from "express";

import { IGetAdminPayoutRequestsUseCase } from "../../../application/interfaces/finance/IGetAdminPayoutRequestsUseCase";

import { adminPayoutRequestsQuerySchema } from "../../../shared/schema/finance/financeSchema";

import { AppError } from "../../../shared/errors/AppError";
import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";
import { AUTH_MESSAGES } from "../../../shared/messages/authMessages";

export class GetAdminPayoutRequestsController {

    constructor(
        private readonly _getAdminPayoutRequestsUseCase:
            IGetAdminPayoutRequestsUseCase,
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
                adminPayoutRequestsQuerySchema.parse(
                    req.query,
                );

            const result =
                await this._getAdminPayoutRequestsUseCase
                    .execute(input);

            res.setHeader(
                "Cache-Control",
                "private, no-store",
            );

            res.status(HttpStatusCode.OK).json({
                success: true,
                message: "Platform payout requests fetched successfully",
                data: result,
            });

        } catch (error) {
            next(error);
        }
    }
}