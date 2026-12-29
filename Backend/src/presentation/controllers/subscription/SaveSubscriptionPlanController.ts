import {
  Request,
  Response,
  NextFunction,
} from "express";

import { ISaveSubscriptionPlanUseCase } from "../../../application/interfaces/subscription/ISaveSubscriptionPlanUseCase";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

// ============================================
// SAVE SUBSCRIPTION PLAN CONTROLLER
// ============================================

export class SaveSubscriptionPlanController {
  constructor(
    private readonly _useCase:
      ISaveSubscriptionPlanUseCase,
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
      // EXTRACT REQUEST DATA
      // ============================================

      const { billingPeriod } = req.params;

      const price: unknown = req.body?.price;

      const isActive: unknown = req.body?.isActive;

      // ============================================
      // VALIDATE REQUEST DATA
      // ============================================

      if (
        typeof billingPeriod !== "string" ||
        typeof price !== "number" ||
        typeof isActive !== "boolean"
      ) {
        throw new AppError(
          "Invalid subscription plan request",

          HttpStatusCode.BAD_REQUEST,
        );
      }

      // ============================================
      // SAVE SUBSCRIPTION PLAN
      // ============================================

      const plan = await this._useCase.execute({
        billingPeriod,

        price,

        isActive,
      });

      res.status(HttpStatusCode.OK).json({
        success: true,

        message:
          "Subscription plan saved successfully",

        data: plan,
      });
    } catch (error) {
      next(error);
    }
  }
}