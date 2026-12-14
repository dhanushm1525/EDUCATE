import { Request, Response, NextFunction } from "express";

import { ICancelLiveSessionBookingUseCase } from "../../../application/interfaces/liveSession/ICancelLiveSessionBookingUseCase";

import {
  liveSessionBookingIdParamsSchema,
  cancelLiveSessionBookingBodySchema,
} from "../../../shared/schema/liveSession/liveSessionBookingSchema";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class CancelLiveSessionBookingController {
  constructor(
    private readonly _cancelLiveSessionBookingUseCase: ICancelLiveSessionBookingUseCase,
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
        liveSessionBookingIdParamsSchema.parse(req.params);

      const { reservationAttemptId, reason } =
        cancelLiveSessionBookingBodySchema.parse(req.body);

      // ============================================
      // EXECUTE USE CASE
      // ============================================

      const result =
        await this._cancelLiveSessionBookingUseCase.execute({
          bookingId,

          userId: req.user.userId,

          reservationAttemptId,

          reason,
        });

      // ============================================
      // SEND RESPONSE
      // ============================================

      res.setHeader("Cache-Control", "no-store");

      res.status(HttpStatusCode.OK).json({
        success: true,

        message: "Live session booking cancelled successfully",

        data: result,
      });
    } catch (error: unknown) {
      next(error);
    }
  }
}