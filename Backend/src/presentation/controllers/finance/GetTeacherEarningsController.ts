import {
    Request,
    Response,
    NextFunction,
} from "express";

import { IGetTeacherEarningsUseCase } from "../../../application/interfaces/finance/IGetTeacherEarningsUseCase";

import { teacherEarningsQuerySchema } from "../../../shared/schema/finance/financeSchema";

import { AppError } from "../../../shared/errors/AppError";
import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";
import { AUTH_MESSAGES } from "../../../shared/messages/authMessages";

export class GetTeacherEarningsController {

    constructor(
        private readonly _getTeacherEarningsUseCase: IGetTeacherEarningsUseCase,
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

            const input =
                teacherEarningsQuerySchema.parse(
                    req.query,
                );

            const result =
                await this._getTeacherEarningsUseCase
                    .execute(
                        req.user.userId,
                        input,
                    );

            res.setHeader(
                "Cache-Control",
                "private, no-store",
            );

            res.status(HttpStatusCode.OK).json({
                success: true,
                message: "Teacher earnings fetched successfully",
                data: result,
            });

        } catch (error) {
            next(error);
        }
    }
}