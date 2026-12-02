import { Request, Response, NextFunction } from "express";

import { IGetStudentCourseWrittenAssignmentsUseCase } from "../../../application/interfaces/writtenAssignment/IGetStudentCourseWrittenAssignmentsUseCase";

import { IIdentifierValidator } from "../../../application/interfaces/services/IIdentifierValidator";

import { AppError } from "../../../shared/errors/AppError";
import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";
import { AUTH_MESSAGES } from "../../../shared/messages/authMessages";

export class GetStudentCourseWrittenAssignmentsController {
    constructor(
        private readonly _getStudentCourseWrittenAssignmentsUseCase: IGetStudentCourseWrittenAssignmentsUseCase,
        private readonly _identifierValidator: IIdentifierValidator,
    ) { }

    async handle(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            if (!req.user) {
                throw new AppError(
                    AUTH_MESSAGES.AUTHENTICATION_REQUIRED,
                    HttpStatusCode.UNAUTHORIZED,
                );
            }

            const { courseId } = req.params;

            if (typeof courseId !== "string" || !courseId.trim()) {
                throw new AppError(
                    "A valid course ID is required",
                    HttpStatusCode.BAD_REQUEST,
                );
            }

            if (!this._identifierValidator.isValid(courseId)) {
                throw new AppError("Invalid course ID", HttpStatusCode.BAD_REQUEST);
            }

            const result =
                await this._getStudentCourseWrittenAssignmentsUseCase.execute(
                    courseId,
                    req.user.userId,
                );

            res.status(HttpStatusCode.OK).json({
                success: true,
                message: "Course written assignments fetched successfully",
                data: result,
            });
        } catch (error) {
            next(error);
        }
    }
}