import {
    Request,
    Response,
    NextFunction,
} from "express";

import { IVerifyLiveSessionPaymentUseCase } from "../../../application/interfaces/liveSession/IVerifyLiveSessionPaymentUseCase";

import {
    liveSessionBookingIdParamsSchema,
    verifyLiveSessionPaymentBodySchema,
} from "../../../shared/schema/liveSession/liveSessionBookingSchema";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class VerifyLiveSessionPaymentController {

    constructor(

        private readonly _verifyPaymentUseCase:
            IVerifyLiveSessionPaymentUseCase,

    ) { }

    async handle(
        req: Request,
        res: Response,
        next: NextFunction,
    ): Promise<void> {

        try {

            if (!req.user) {

                throw new AppError(
                    "Unauthorized",
                    HttpStatusCode.UNAUTHORIZED,
                );
            }

            const { bookingId } =
                liveSessionBookingIdParamsSchema.parse(
                    req.params,
                );

            const paymentDetails =
                verifyLiveSessionPaymentBodySchema.parse(
                    req.body,
                );

            const result =
                await this._verifyPaymentUseCase.execute({

                    bookingId,

                    userId:
                        req.user.userId,

                    ...paymentDetails,
                });

            res.setHeader(
                "Cache-Control",
                "no-store",
            );

            res.status(HttpStatusCode.OK).json({

                success: true,

                message:
                    result.outcome === "confirmed"
                        ? "Live session booking confirmed successfully"
                        : "Payment received but booking could not be confirmed. Refund requested.",

                data: result,
            });

        } catch (error: unknown) {

            next(error);
        }
    }
}