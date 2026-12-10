import {
    Request,
    Response,
    NextFunction,
} from "express";

import { IGetAdminEarningsUseCase } from "../../../application/interfaces/finance/IGetAdminEarningsUseCase";

import { adminEarningsQuerySchema } from "../../../shared/schema/finance/financeSchema";

import { AppError } from "../../../shared/errors/AppError";
import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";
import { AUTH_MESSAGES } from "../../../shared/messages/authMessages";

export class GetAdminEarningsController {

    constructor(
        private readonly _getAdminEarningsUseCase:
            IGetAdminEarningsUseCase,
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

            const input = adminEarningsQuerySchema.parse(req.query,);

            const result = await this._getAdminEarningsUseCase.execute(input);

            res.setHeader(
                "Cache-Control",
                "private, no-store",
            );

            res.status(HttpStatusCode.OK).json({
                success: true,
                message: "Platform earnings fetched successfully",
                data: result,
            });

        } catch (error) {
            next(error);
        }
    }
}