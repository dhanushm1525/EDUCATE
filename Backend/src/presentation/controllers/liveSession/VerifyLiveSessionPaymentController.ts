import { Request, Response, NextFunction } from "express";

import { IVerifyLiveSessionPaymentUseCase } from "../../../application/interfaces/liveSession/IVerifyLiveSessionPaymentUseCase";

import {
  liveSessionBookingIdParamsSchema,
  verifyLiveSessionPaymentBodySchema,
} from "../../../shared/schema/liveSession/liveSessionBookingSchema";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class VerifyLiveSessionPaymentController {
  constructor(
    private readonly _verifyPaymentUseCase: IVerifyLiveSessionPaymentUseCase,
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

      const paymentDetails =
        verifyLiveSessionPaymentBodySchema.parse(req.body);

      // ============================================
      // EXECUTE USE CASE
      // ============================================

      const result = await this._verifyPaymentUseCase.execute({
        bookingId,

        userId: req.user.userId,

        ...paymentDetails,
      });

      // ============================================
      // SEND RESPONSE
      // ============================================

      res.setHeader("Cache-Control", "no-store");

      res.status(HttpStatusCode.OK).json({
        success: true,

        message: "Live session payment verification completed",

        data: result,
      });
    } catch (error: unknown) {
      next(error);
    }
  }
}