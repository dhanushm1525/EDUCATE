import {
    Request,
    Response,
    NextFunction,
} from "express";

import { IUpdateLiveSessionUseCase } from "../../../application/interfaces/liveSession/IUpdateLiveSessionUseCase";

import {
    liveSessionIdParamsSchema,
    updateLiveSessionBodySchema,
} from "../../../shared/schema/liveSession/liveSessionSchema";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class UpdateLiveSessionController {
    constructor(
        private readonly _updateLiveSessionUseCase:
            IUpdateLiveSessionUseCase,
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

            const dto =
                updateLiveSessionBodySchema.parse(
                    req.body,
                );

            const session =
                await this._updateLiveSessionUseCase
                    .execute(
                        liveSessionId,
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
                    "Live session updated successfully",

                data: session,
            });
        } catch (error) {
            next(error);
        }
    }
}