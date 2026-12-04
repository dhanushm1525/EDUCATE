import { Request, Response, NextFunction } from "express";

import { IGetTeacherWrittenAssignmentsUseCase } from "../../../application/interfaces/writtenAssignment/IGetTeacherWrittenAssignmentsUseCase";

import { AppError } from "../../../shared/errors/AppError";
import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class GetTeacherWrittenAssignmentsController {
    constructor(
        private readonly _getTeacherWrittenAssignmentsUseCase: IGetTeacherWrittenAssignmentsUseCase,
    ) { }

    async handle(
        req: Request,
        res: Response,
        next: NextFunction,
    ): Promise<void> {
        try {
            if (!req.user?.userId) {
                throw new AppError(
                    "Authentication required",
                    HttpStatusCode.UNAUTHORIZED,
                );
            }

            const result =
                await this._getTeacherWrittenAssignmentsUseCase.execute(
                    req.user.userId,
                );

            res.status(HttpStatusCode.OK).json({
                success: true,
                message: "Teacher written assignments retrieved successfully",
                data: result,
            });
        } catch (error) {
            next(error);
        }
    }
}