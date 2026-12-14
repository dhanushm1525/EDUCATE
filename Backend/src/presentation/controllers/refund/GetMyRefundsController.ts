import { Request, Response, NextFunction } from "express";

import { IGetMyRefundsUseCase } from "../../../application/interfaces/refund/IGetMyRefundsUseCase";

import { getMyRefundsQuerySchema } from "../../../shared/schema/refund/refundSchema";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class GetMyRefundsController {
  constructor(private readonly _getMyRefundsUseCase: IGetMyRefundsUseCase) {}

  async handle(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new AppError("Unauthorized", HttpStatusCode.UNAUTHORIZED);
      }

      const query = getMyRefundsQuerySchema.parse(req.query);

      const result = await this._getMyRefundsUseCase.execute(req.user.userId, query);

      res.setHeader("Cache-Control", "no-store");

      res.status(HttpStatusCode.OK).json({
        success: true,

        message: "Refund history retrieved successfully",

        data: result,
      });
    } catch (error: unknown) {
      next(error);
    }
  }
}
