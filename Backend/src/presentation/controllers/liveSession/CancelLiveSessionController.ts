import { Request, Response, NextFunction } from "express";

import { ICancelLiveSessionUseCase } from "../../../application/interfaces/liveSession/ICancelLiveSessionUseCase";

import {
  liveSessionIdParamsSchema,
  cancelLiveSessionBodySchema,
} from "../../../shared/schema/liveSession/liveSessionSchema";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class CancelLiveSessionController {
  constructor(
    private readonly _cancelLiveSessionUseCase: ICancelLiveSessionUseCase,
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

      const { liveSessionId } =
        liveSessionIdParamsSchema.parse(req.params);

      const { reason } =
        cancelLiveSessionBodySchema.parse(req.body);

      // ============================================
      // EXECUTE USE CASE
      // ============================================

      const result =
        await this._cancelLiveSessionUseCase.execute({
          liveSessionId,

          teacherId: req.user.userId,

          reason,
        });

      // ============================================
      // SEND RESPONSE
      // ============================================

      res.setHeader("Cache-Control", "no-store");

      res.status(HttpStatusCode.OK).json({
        success: true,

        message: "Live session cancelled successfully",

        data: result,
      });
    } catch (error: unknown) {
      next(error);
    }
  }
}