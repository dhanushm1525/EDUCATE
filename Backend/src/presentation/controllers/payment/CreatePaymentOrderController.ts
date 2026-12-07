
import { Request, Response, NextFunction } from "express";

import { ICreatePaymentOrderUseCase } from "../../../application/interfaces/payment/ICreatePaymentOrderUseCase";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";
import { AppError } from "../../../shared/errors/AppError";

export class CreatePaymentOrderController {
  constructor(
    private readonly _createPaymentOrderUseCase: ICreatePaymentOrderUseCase,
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

      const courseId = req.params.courseId;

      if (typeof courseId !== "string" || !courseId.trim()) {
        throw new AppError(
          "A valid course ID is required",
          HttpStatusCode.BAD_REQUEST,
        );
      }

      const result = await this._createPaymentOrderUseCase.execute(
        req.user.userId,
        courseId,
      );

      res.status(HttpStatusCode.CREATED).json({
        success: true,
        message: "Payment order created successfully",
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }
}
