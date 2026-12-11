import {
    Request,
    Response,
    NextFunction,
} from "express";

import { IGetTeacherLiveSessionsUseCase } from "../../../application/interfaces/liveSession/IGetTeacherLiveSessionsUseCase";

import { getTeacherLiveSessionsQuerySchema } from "../../../shared/schema/liveSession/liveSessionSchema";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class GetTeacherLiveSessionsController {
    constructor(
        private readonly _getTeacherLiveSessionsUseCase:
            IGetTeacherLiveSessionsUseCase,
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

            const dto =
                getTeacherLiveSessionsQuerySchema
                    .parse(req.query);

            const result =
                await this._getTeacherLiveSessionsUseCase
                    .execute(
                        req.user.userId,
                        dto,
                    );

            res.setHeader(
                "Cache-Control",
                "no-store",
            );

            res.status(
                HttpStatusCode.OK,
            ).json({
                success: true,

                message:
                    "Live sessions retrieved successfully",

                data: result,
            });
        } catch (error) {
            next(error);
        }
    }
}