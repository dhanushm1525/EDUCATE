import {
    Request,
    Response,
    NextFunction,
} from "express";

import { IGetPublishedLiveSessionByIdUseCase } from "../../../application/interfaces/liveSession/IGetPublishedLiveSessionByIdUseCase";

import { publicLiveSessionParamsSchema } from "../../../shared/schema/liveSession/publicLiveSessionSchema";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class GetPublishedLiveSessionByIdController {

    constructor(

        private readonly _getPublishedLiveSessionByIdUseCase:
            IGetPublishedLiveSessionByIdUseCase,

    ) { }

    async handle(

        req: Request,

        res: Response,

        next: NextFunction,

    ): Promise<void> {

        try {

            const { liveSessionId } =
                publicLiveSessionParamsSchema.parse(
                    req.params,
                );

            const result =
                await this
                    ._getPublishedLiveSessionByIdUseCase
                    .execute(liveSessionId);

            res.setHeader(
                "Cache-Control",
                "no-store",
            );

            res.status(HttpStatusCode.OK).json({

                success: true,

                message:
                    "Live session retrieved successfully",

                data: result,

            });

        } catch (error) {

            next(error);

        }
    }
}