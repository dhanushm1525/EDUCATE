import {
    Request,
    Response,
    NextFunction,
} from "express";

import { IReserveLiveSessionUseCase } from "../../../application/interfaces/liveSession/IReserveLiveSessionUseCase";

import { reserveLiveSessionParamsSchema } from "../../../shared/schema/liveSession/liveSessionBookingSchema";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class ReserveLiveSessionController {

    constructor(

        private readonly _reserveLiveSessionUseCase:
            IReserveLiveSessionUseCase,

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

            const { liveSessionId } =
                reserveLiveSessionParamsSchema.parse(
                    req.params,
                );

            const reservation =
                await this._reserveLiveSessionUseCase
                    .execute(
                        liveSessionId,
                        req.user.userId,
                    );

            res.setHeader(
                "Cache-Control",
                "no-store",
            );

            res.status(HttpStatusCode.OK).json({

                success: true,

                message:
                    "Live session reservation retrieved successfully",

                data: reservation,
            });

        } catch (error: unknown) {

            next(error);
        }
    }
}