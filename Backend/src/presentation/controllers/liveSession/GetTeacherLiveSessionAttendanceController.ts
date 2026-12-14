import { Request, Response, NextFunction } from "express";

import { IGetTeacherLiveSessionAttendanceUseCase } from "../../../application/interfaces/liveSession/IGetTeacherLiveSessionAttendanceUseCase";

import {
    liveSessionIdParamsSchema,
    getTeacherLiveSessionAttendanceQuerySchema,
} from "../../../shared/schema/liveSession/liveSessionSchema";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class GetTeacherLiveSessionAttendanceController {
    constructor(
        private readonly _getTeacherLiveSessionAttendanceUseCase: IGetTeacherLiveSessionAttendanceUseCase,
    ) { }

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

            const dto =
                getTeacherLiveSessionAttendanceQuerySchema.parse(
                    req.query,
                );

            const result =
                await this._getTeacherLiveSessionAttendanceUseCase.execute(
                    liveSessionId,
                    req.user.userId,
                    dto,
                );

            res.setHeader("Cache-Control", "no-store");

            res.status(HttpStatusCode.OK).json({
                success: true,

                message: "Live session attendance retrieved successfully",

                data: result,
            });
        } catch (error: unknown) {
            next(error);
        }
    }
}