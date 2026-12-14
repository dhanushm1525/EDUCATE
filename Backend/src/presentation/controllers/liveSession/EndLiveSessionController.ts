import {
  Request,
  Response,
  NextFunction,
} from "express";

import { IEndLiveSessionUseCase } from "../../../application/interfaces/liveSession/IEndLiveSessionUseCase";

import { liveSessionIdParamsSchema } from "../../../shared/schema/liveSession/liveSessionSchema";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class EndLiveSessionController {
  constructor(
    private readonly _endLiveSessionUseCase: IEndLiveSessionUseCase,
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
        await this._endLiveSessionUseCase.execute(
          liveSessionId,

          req.user.userId,
        );

      res.setHeader("Cache-Control", "no-store");

      res.status(HttpStatusCode.OK).json({
        success: true,

        message: "Live session ended successfully",

        data: result,
      });
    } catch (error: unknown) {
      next(error);
    }
  }
}