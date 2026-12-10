import {
    Request,
    Response,
    NextFunction,
} from "express";

import { ISettlePayoutUseCase } from "../../../application/interfaces/finance/ISettlePayoutUseCase";

import {
    payoutParamsSchema,
    settlePayoutSchema,
} from "../../../shared/schema/finance/payoutSchema";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

import { AUTH_MESSAGES } from "../../../shared/messages/authMessages";

export class SettlePayoutController {

    constructor(
        private readonly _settlePayoutUseCase:
            ISettlePayoutUseCase,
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

            const { payoutId } =
                payoutParamsSchema.parse(
                    req.params,
                );

            const input =
                settlePayoutSchema.parse(
                    req.body,
                );

            const result =
                await this._settlePayoutUseCase
                    .execute(
                        req.user.userId,
                        payoutId,
                        input,
                    );

            res.setHeader(
                "Cache-Control",
                "private, no-store",
            );

            res.status(
                HttpStatusCode.OK,
            ).json({

                success: true,

                message: result.alreadyCompleted
                    ? "Payout is already settled"
                    : "Payout settled successfully",

                data: result,
            });

        } catch (error) {

            next(error);
        }
    }
}