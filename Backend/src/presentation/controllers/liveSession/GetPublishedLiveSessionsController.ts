import {
    Request,
    Response,
    NextFunction,
} from "express";

import { IGetPublishedLiveSessionsUseCase } from "../../../application/interfaces/liveSession/IGetPublishedLiveSessionsUseCase";

import { publicLiveSessionQuerySchema } from "../../../shared/schema/liveSession/publicLiveSessionSchema";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class GetPublishedLiveSessionsController {

    constructor(

        private readonly _getPublishedLiveSessionsUseCase:
            IGetPublishedLiveSessionsUseCase,

    ) { }

    async handle(

        req: Request,

        res: Response,

        next: NextFunction,

    ): Promise<void> {

        try {

            const dto =
                publicLiveSessionQuerySchema.parse(
                    req.query,
                );

            const result =
                await this
                    ._getPublishedLiveSessionsUseCase
                    .execute(dto);

            res.setHeader(
                "Cache-Control",
                "no-store",
            );

            res.status(HttpStatusCode.OK).json({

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