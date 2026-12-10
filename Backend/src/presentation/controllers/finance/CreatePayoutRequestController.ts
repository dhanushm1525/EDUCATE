import {
    Request,
    Response,
    NextFunction,
} from "express";

import { ICreatePayoutRequestUseCase } from "../../../application/interfaces/finance/ICreatePayoutRequestUseCase";

import { createPayoutRequestSchema } from "../../../shared/schema/finance/payoutSchema";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

import { AUTH_MESSAGES } from "../../../shared/messages/authMessages";

export class CreatePayoutRequestController {

    constructor(
        private readonly _createPayoutRequestUseCase:
            ICreatePayoutRequestUseCase,
    ) { }

    async handle(
        req: Request,
        res: Response,
        next: NextFunction,
    ): Promise<void> {

        try {

            if (!req.user?.userId) {
                throw new AppError(
                    AUTH_MESSAGES.AUTHENTICATION_REQUIRED,
                    HttpStatusCode.UNAUTHORIZED,
                );
            }

            const input =
                createPayoutRequestSchema.parse(
                    req.body,
                );

            const result =
                await this._createPayoutRequestUseCase
                    .execute(
                        req.user.userId,
                        input,
                    );

            res.setHeader(
                "Cache-Control",
                "private, no-store",
            );

            res.status(
                result.alreadyCompleted
                    ? HttpStatusCode.OK
                    : HttpStatusCode.CREATED,
            ).json({

                success: true,

                message: result.alreadyCompleted
                    ? "Payout request already exists"
                    : "Payout request created successfully",

                data: result,
            });

        } catch (error) {

            next(error);
        }
    }
}