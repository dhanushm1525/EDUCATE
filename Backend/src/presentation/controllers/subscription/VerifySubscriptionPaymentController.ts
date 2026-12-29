import {
  Request,
  Response,
  NextFunction,
} from "express";

import { IVerifySubscriptionPaymentUseCase } from "../../../application/interfaces/subscription/IVerifySubscriptionPaymentUseCase";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

// ============================================
// VERIFY SUBSCRIPTION PAYMENT CONTROLLER
// ============================================

export class VerifySubscriptionPaymentController {
  constructor(
    private readonly _useCase:
      IVerifySubscriptionPaymentUseCase,
  ) {}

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

      const razorpayOrderId: unknown =
        req.body?.razorpayOrderId;

      const razorpayPaymentId: unknown =
        req.body?.razorpayPaymentId;

      const razorpaySignature: unknown =
        req.body?.razorpaySignature;

      if (
        typeof razorpayOrderId !== "string" ||
        typeof razorpayPaymentId !== "string" ||
        typeof razorpaySignature !== "string"
      ) {
        throw new AppError(
          "Invalid subscription verification request",

          HttpStatusCode.BAD_REQUEST,
        );
      }

      const result =
        await this._useCase.execute(
          req.user.userId,

          {
            razorpayOrderId,

            razorpayPaymentId,

            razorpaySignature,
          },
        );

      res.status(HttpStatusCode.OK).json({
        success: true,

        message: result.alreadyCompleted
          ? "Subscription payment already completed"
          : "Subscription activated successfully",

        data: result,
      });
    } catch (error) {
      next(error);
    }
  }
}