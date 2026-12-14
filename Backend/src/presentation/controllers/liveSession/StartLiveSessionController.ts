import {
  Request,
  Response,
  NextFunction,
} from "express";

import { IStartLiveSessionUseCase } from "../../../application/interfaces/liveSession/IStartLiveSessionUseCase";

import { liveSessionIdParamsSchema } from "../../../shared/schema/liveSession/liveSessionSchema";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class StartLiveSessionController {
  constructor(
    private readonly _startLiveSessionUseCase: IStartLiveSessionUseCase,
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

      const { liveSessionId } =
        liveSessionIdParamsSchema.parse(req.params);

      const result =
        await this._startLiveSessionUseCase.execute(
          liveSessionId,

          req.user.userId,
        );

      res.setHeader("Cache-Control", "no-store");

      res.status(HttpStatusCode.OK).json({
        success: true,

        message: "Live session started successfully",

        data: result,
      });
    } catch (error: unknown) {
      next(error);
    }
  }
}