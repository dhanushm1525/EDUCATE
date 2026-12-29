import {
  Request,
  Response,
  NextFunction,
} from "express";

import { IGetSubscriptionPlansUseCase } from "../../../application/interfaces/subscription/IGetSubscriptionPlansUseCase";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

// ============================================
// GET SUBSCRIPTION PLANS CONTROLLER
// ============================================

export class GetSubscriptionPlansController {
  constructor(
    private readonly _useCase:
      IGetSubscriptionPlansUseCase,

    private readonly _includeInactive = false,
  ) {}

  async handle(
    req: Request,

    res: Response,

    next: NextFunction,
  ): Promise<void> {
    try {
      // ============================================
      // VERIFY AUTHENTICATED USER
      // ============================================

      if (!req.user) {
        throw new AppError(
          "Unauthorized",

          HttpStatusCode.UNAUTHORIZED,
        );
      }

      // ============================================
      // RETRIEVE SUBSCRIPTION PLANS
      // ============================================

      const plans =
        await this._useCase.execute(
          this._includeInactive,
        );

      res.status(HttpStatusCode.OK).json({
        success: true,

        message:
          "Subscription plans retrieved successfully",

        data: plans,
      });
    } catch (error) {
      next(error);
    }
  }
}