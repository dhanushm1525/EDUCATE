import { Request, Response, NextFunction } from "express";

import { IRefreshLiveSessionRefundUseCase } from "../../../application/interfaces/refund/IRefreshLiveSessionRefundUseCase";

import { refundIdParamsSchema } from "../../../shared/schema/refund/refundSchema";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class RefreshLiveSessionRefundController {
  constructor(
    private readonly _refreshLiveSessionRefundUseCase: IRefreshLiveSessionRefundUseCase,
  ) {}

  async handle(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new AppError("Unauthorized", HttpStatusCode.UNAUTHORIZED);
      }

      const { refundId } = refundIdParamsSchema.parse(req.params);

      const result = await this._refreshLiveSessionRefundUseCase.execute({
        refundId,

        userId: req.user.userId,

        role: req.user.role,
      });

      res.setHeader("Cache-Control", "no-store");

      res.status(HttpStatusCode.OK).json({
        success: true,

        message: "Refund status refreshed successfully",

        data: result,
      });
    } catch (error: unknown) {
      next(error);
    }
  }
}
