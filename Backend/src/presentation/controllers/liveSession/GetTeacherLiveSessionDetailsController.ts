import {
    Request,
    Response,
    NextFunction,
} from "express";

import { IGetTeacherLiveSessionDetailsUseCase } from "../../../application/interfaces/liveSession/IGetTeacherLiveSessionDetailsUseCase";

import { liveSessionIdParamsSchema } from "../../../shared/schema/liveSession/liveSessionSchema";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class GetTeacherLiveSessionDetailsController {
    constructor(
        private readonly _getTeacherLiveSessionDetailsUseCase:
            IGetTeacherLiveSessionDetailsUseCase,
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
                liveSessionIdParamsSchema.parse(
                    req.params,
                );

            const session =
                await this._getTeacherLiveSessionDetailsUseCase
                    .execute(
                        liveSessionId,
                        req.user.userId,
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
                    "Live session retrieved successfully",

                data: session,
            });
        } catch (error) {
            next(error);
        }
    }
}