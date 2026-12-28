import {
    Request,
    Response,
    NextFunction,
} from "express";

import { IGetMyCertificatesUseCase } from "../../../application/interfaces/certificate/IGetMyCertificatesUseCase";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class GetMyCertificatesController {
    constructor(
        private readonly _useCase:
            IGetMyCertificatesUseCase,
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

            const certificates =
                await this._useCase.execute(
                    req.user.userId,
                );

            res.setHeader(
                "Cache-Control",
                "no-store",
            );

            res.status(HttpStatusCode.OK).json({
                success: true,

                message:
                    "Certificates fetched successfully",

                data:
                    certificates,
            });
        } catch (error) {
            next(error);
        }
    }
}