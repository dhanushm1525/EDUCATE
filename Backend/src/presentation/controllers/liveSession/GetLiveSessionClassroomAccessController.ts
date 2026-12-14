import {
  Request,
  Response,
  NextFunction,
} from "express";

import { IGetLiveSessionClassroomAccessUseCase } from "../../../application/interfaces/liveSession/IGetLiveSessionClassroomAccessUseCase";

import { liveSessionIdParamsSchema } from "../../../shared/schema/liveSession/liveSessionSchema";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class GetLiveSessionClassroomAccessController {
  constructor(
    private readonly _getClassroomAccessUseCase: IGetLiveSessionClassroomAccessUseCase,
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

      // ============================================
      // EXECUTE USE CASE
      // ============================================

      const result =
        await this._getClassroomAccessUseCase.execute(
          liveSessionId,

          req.user.userId,
        );

      // ============================================
      // SEND RESPONSE
      // ============================================

      res.setHeader("Cache-Control", "no-store");

      res.status(HttpStatusCode.OK).json({
        success: true,

        message: "Classroom access authorized successfully",

        data: result,
      });
    } catch (error: unknown) {
      next(error);
    }
  }
}