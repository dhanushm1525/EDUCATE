import {
    Request,
    Response,
    NextFunction,
} from "express";

import { IGetMyLiveSessionBookingDetailsUseCase } from "../../../application/interfaces/liveSession/IGetMyLiveSessionBookingDetailsUseCase";

import { liveSessionBookingIdParamsSchema } from "../../../shared/schema/liveSession/liveSessionBookingSchema";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class GetMyLiveSessionBookingDetailsController {

    constructor(

        private readonly _getMyLiveSessionBookingDetailsUseCase:
            IGetMyLiveSessionBookingDetailsUseCase,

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

            const booking =
                await this._getMyLiveSessionBookingDetailsUseCase
                    .execute(
                        bookingId,
                        req.user.userId,
                    );

            res.setHeader(
                "Cache-Control",
                "no-store",
            );

            res.status(HttpStatusCode.OK).json({

                success: true,

                message:
                    "Live session booking retrieved successfully",

                data: booking,
            });

        } catch (error: unknown) {

            next(error);
        }
    }
}