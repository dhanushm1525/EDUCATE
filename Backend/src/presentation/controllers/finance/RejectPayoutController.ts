import {
    Request,
    Response,
    NextFunction,
} from "express";

import { IRejectPayoutUseCase } from "../../../application/interfaces/finance/IRejectPayoutUseCase";

import {
    payoutParamsSchema,
    rejectPayoutSchema,
} from "../../../shared/schema/finance/payoutSchema";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

import { AUTH_MESSAGES } from "../../../shared/messages/authMessages";

export class RejectPayoutController {

    constructor(
        private readonly _rejectPayoutUseCase:
            IRejectPayoutUseCase,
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
                rejectPayoutSchema.parse(
                    req.body,
                );

            const result =
                await this._rejectPayoutUseCase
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
                    ? "Payout is already rejected"
                    : "Payout rejected successfully",

                data: result,
            });

        } catch (error) {

            next(error);
        }
    }
}