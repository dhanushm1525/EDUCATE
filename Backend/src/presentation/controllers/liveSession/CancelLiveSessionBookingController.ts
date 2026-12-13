import {
    Request,
    Response,
    NextFunction,
} from "express";

import { ICancelLiveSessionBookingUseCase } from "../../../application/interfaces/liveSession/ICancelLiveSessionBookingUseCase";

import {
    liveSessionBookingIdParamsSchema,
    cancelLiveSessionBookingBodySchema,
} from "../../../shared/schema/liveSession/liveSessionBookingSchema";

import { RefundStatus } from "../../../shared/enums/RefundStatus";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class CancelLiveSessionBookingController {

    constructor(

        private readonly _cancelLiveSessionBookingUseCase:
            ICancelLiveSessionBookingUseCase,

    ) {}

    async handle(
        req: Request,
        res: Response,
        next: NextFunction,
    ): Promise<void> {

        try {

            // ============================================
            // VALIDATE AUTHENTICATED USER
            // ============================================

            if (!req.user) {

                throw new AppError(
                    "Unauthorized",
                    HttpStatusCode.UNAUTHORIZED,
                );
            }

            // ============================================
            // PARSE REQUEST
            // ============================================

            const { bookingId } =
                liveSessionBookingIdParamsSchema.parse(
                    req.params,
                );

            const {
                reservationAttemptId,
                reason,
            } =
                cancelLiveSessionBookingBodySchema.parse(
                    req.body,
                );

            // ============================================
            // EXECUTE USE CASE
            // ============================================

            const result =
                await this._cancelLiveSessionBookingUseCase
                    .execute({

                        bookingId,

                        userId:
                            req.user.userId,

                        reservationAttemptId,

                        reason,
                    });

            // ============================================
            // DETERMINE RESPONSE MESSAGE
            // ============================================

            let message: string;

            if (
                result.refundStatus ===
                RefundStatus.PROCESSED
            ) {

                message =
                    "Booking cancelled and refund successfully processed";

            } else if (
                result.refundStatus ===
                RefundStatus.FAILED
            ) {

                message =
                    "Booking cancelled, but refund processing requires assistance";

            } else {

                message =
                    "Booking cancelled successfully. Refund is being processed";
            }

            // ============================================
            // SEND RESPONSE
            // ============================================

            res.setHeader(
                "Cache-Control",
                "no-store",
            );

            res.status(HttpStatusCode.OK).json({

                success: true,

                message,

                data: result,
            });

        } catch (error: unknown) {

            next(error);
        }
    }
}