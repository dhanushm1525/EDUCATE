import {
    Request,
    Response,
    NextFunction,
} from "express";

import { ICreateLiveSessionCheckoutOrderUseCase } from "../../../application/interfaces/liveSession/ICreateLiveSessionCheckoutOrderUseCase";

import {
    liveSessionBookingIdParamsSchema,
    createLiveSessionCheckoutBodySchema,
} from "../../../shared/schema/liveSession/liveSessionBookingSchema";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class CreateLiveSessionCheckoutOrderController {

    constructor(

        private readonly _createCheckoutOrderUseCase:
            ICreateLiveSessionCheckoutOrderUseCase,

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

            const { reservationAttemptId } =
                createLiveSessionCheckoutBodySchema.parse(
                    req.body,
                );

            const result =
                await this._createCheckoutOrderUseCase.execute({

                    bookingId,

                    userId: req.user.userId,

                    reservationAttemptId,
                });

            res.setHeader(
                "Cache-Control",
                "no-store",
            );

            res.status(HttpStatusCode.OK).json({

                success: true,

                message:
                    "Live session checkout order retrieved successfully",

                data: result,
            });

        } catch (error: unknown) {

            next(error);
        }
    }
}