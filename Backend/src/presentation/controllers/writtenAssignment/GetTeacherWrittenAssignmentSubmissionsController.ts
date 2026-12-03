import { Request, Response, NextFunction } from "express";

import { IGetTeacherWrittenAssignmentSubmissionsUseCase } from "../../../application/interfaces/writtenAssignment/IGetTeacherWrittenAssignmentSubmissionsUseCase";
import { IIdentifierValidator } from "../../../application/interfaces/services/IIdentifierValidator";

import { AppError } from "../../../shared/errors/AppError";
import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class GetTeacherWrittenAssignmentSubmissionsController {
    constructor(
        private readonly _getSubmissionsUseCase: IGetTeacherWrittenAssignmentSubmissionsUseCase,
        private readonly _identifierValidator: IIdentifierValidator,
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

            const { writtenAssignmentId } = req.params;

            if (
                typeof writtenAssignmentId !== "string" ||
                !this._identifierValidator.isValid(writtenAssignmentId)
            ) {
                throw new AppError(
                    "Invalid written assignment ID",
                    HttpStatusCode.BAD_REQUEST,
                );
            }

            const result = await this._getSubmissionsUseCase.execute(
                writtenAssignmentId,
                req.user.userId,
            );

            res.status(HttpStatusCode.OK).json({
                success: true,
                message: "Written assignment submissions retrieved successfully",
                data: result,
            });
        } catch (error) {
            next(error);
        }
    }
}