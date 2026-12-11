import {
    Request,
    Response,
    NextFunction,
} from "express";

import { IGetMyLiveSessionBookingsUseCase } from "../../../application/interfaces/liveSession/IGetMyLiveSessionBookingsUseCase";

import { getMyLiveSessionBookingsQuerySchema } from "../../../shared/schema/liveSession/liveSessionBookingSchema";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class GetMyLiveSessionBookingsController {

    constructor(

        private readonly _getMyLiveSessionBookingsUseCase:
            IGetMyLiveSessionBookingsUseCase,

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

            const dto =
                getMyLiveSessionBookingsQuerySchema
                    .parse(req.query);

            const result =
                await this._getMyLiveSessionBookingsUseCase
                    .execute(
                        req.user.userId,
                        dto,
                    );

            res.setHeader(
                "Cache-Control",
                "no-store",
            );

            res.status(HttpStatusCode.OK).json({

                success: true,

                message:
                    "Live session bookings retrieved successfully",

                data: result,
            });

        } catch (error: unknown) {

            next(error);
        }
    }
}