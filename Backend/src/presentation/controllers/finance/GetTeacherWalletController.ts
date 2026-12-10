import {
    Request,
    Response,
    NextFunction,
} from "express";

import { IGetTeacherWalletUseCase } from "../../../application/interfaces/finance/IGetTeacherWalletUseCase";

import { AppError } from "../../../shared/errors/AppError";
import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";
import { AUTH_MESSAGES } from "../../../shared/messages/authMessages";

export class GetTeacherWalletController {

    constructor(
        private readonly _getTeacherWalletUseCase:
            IGetTeacherWalletUseCase,
    ) { }

    async handle(
        req: Request,
        res: Response,
        next: NextFunction,
    ): Promise<void> {

        try {
            if (!req.user) {
                throw new AppError(
                    AUTH_MESSAGES.AUTHENTICATION_REQUIRED,
                    HttpStatusCode.UNAUTHORIZED,
                );
            }

            const result =
                await this._getTeacherWalletUseCase
                    .execute(req.user.userId);

            res.setHeader(
                "Cache-Control",
                "private, no-store",
            );

            res.status(HttpStatusCode.OK).json({
                success: true,
                message: "Teacher wallet fetched successfully",
                data: result,
            });

        } catch (error) {
            next(error);
        }
    }
}