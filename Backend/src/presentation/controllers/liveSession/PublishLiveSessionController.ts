import {
    Request,
    Response,
    NextFunction,
} from "express";

import { IPublishLiveSessionUseCase } from "../../../application/interfaces/liveSession/IPublishLiveSessionUseCase";

import { liveSessionIdParamsSchema } from "../../../shared/schema/liveSession/liveSessionSchema";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class PublishLiveSessionController {
    constructor(
        private readonly _publishLiveSessionUseCase:
            IPublishLiveSessionUseCase,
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
                await this._publishLiveSessionUseCase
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
                    "Live session published successfully",

                data: session,
            });
        } catch (error) {
            next(error);
        }
    }
}