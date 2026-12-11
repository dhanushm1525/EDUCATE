import {
    Request,
    Response,
    NextFunction,
} from "express";

import { ICreateLiveSessionUseCase } from "../../../application/interfaces/liveSession/ICreateLiveSessionUseCase";

import { createLiveSessionBodySchema } from "../../../shared/schema/liveSession/liveSessionSchema";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class CreateLiveSessionController {
    constructor(
        private readonly _createLiveSessionUseCase:
            ICreateLiveSessionUseCase,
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
                createLiveSessionBodySchema.parse(
                    req.body,
                );

            const session =
                await this._createLiveSessionUseCase
                    .execute(
                        req.user.userId,
                        dto,
                    );

            res.setHeader(
                "Cache-Control",
                "no-store",
            );

            res.status(
                HttpStatusCode.CREATED,
            ).json({
                success: true,

                message:
                    "Live session created successfully",

                data: session,
            });
        } catch (error) {
            next(error);
        }
    }
}