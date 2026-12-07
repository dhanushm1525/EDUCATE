import { Request, Response, NextFunction } from "express";

import { IHandlePaymentWebhookUseCase } from "../../../application/interfaces/payment/IHandlePaymentWebhookUseCase";

import { AppError } from "../../../shared/errors/AppError";
import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class HandlePaymentWebhookController {
  constructor(
    private readonly _handlePaymentWebhookUseCase: IHandlePaymentWebhookUseCase,
  ) {}

  async handle(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const rawBody = (
        req as Request & { rawBody?: Buffer }
      ).rawBody;

      const signature = req.header("x-razorpay-signature");

      if (!rawBody || !signature) {
        throw new AppError(
          "Missing webhook body or signature",
          HttpStatusCode.BAD_REQUEST,
        );
      }

      await this._handlePaymentWebhookUseCase.execute({
        rawBody: rawBody.toString("utf8"),
        signature,
      });

      res.status(HttpStatusCode.OK).json({
        success: true,
        message: "Webhook processed successfully",
      });
    } catch (error) {
      next(error);
    }
  }
}
