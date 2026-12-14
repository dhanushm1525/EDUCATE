import { Request, Response, NextFunction } from "express";

import { ICancelLiveSessionReservationUseCase } from "../../../application/interfaces/liveSession/ICancelLiveSessionReservationUseCase";
import {
  liveSessionBookingIdParamsSchema,
  cancelLiveSessionReservationQuerySchema,
} from "../../../shared/schema/liveSession/liveSessionBookingSchema";
import { AppError } from "../../../shared/errors/AppError";
import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class CancelLiveSessionReservationController {
  constructor(
    private readonly _cancelLiveSessionReservationUseCase: ICancelLiveSessionReservationUseCase,
  ) {}

  async handle(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new AppError("Unauthorized", HttpStatusCode.UNAUTHORIZED);
      }

      const { bookingId } = liveSessionBookingIdParamsSchema.parse(req.params);
      const { reservationAttemptId } = cancelLiveSessionReservationQuerySchema.parse(req.query);

      const result = await this._cancelLiveSessionReservationUseCase.execute(
        bookingId,
        req.user.userId,
        reservationAttemptId,
      );

      res.setHeader("Cache-Control", "no-store");
      res.status(HttpStatusCode.OK).json({
        success: true,
        message: "Live session reservation released successfully",
        data: result,
      });
    } catch (error: unknown) {
      next(error);
    }
  }
}
