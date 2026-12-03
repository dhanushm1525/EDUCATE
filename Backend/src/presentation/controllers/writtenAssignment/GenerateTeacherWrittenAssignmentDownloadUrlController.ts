import { Request, Response, NextFunction } from "express";

import { IGenerateTeacherWrittenAssignmentDownloadUrlUseCase } from "../../../application/interfaces/writtenAssignment/IGenerateTeacherWrittenAssignmentDownloadUrlUseCase";
import { IIdentifierValidator } from "../../../application/interfaces/services/IIdentifierValidator";

import { AppError } from "../../../shared/errors/AppError";
import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";
import { AUTH_MESSAGES } from "../../../shared/messages/authMessages";

export class GenerateTeacherWrittenAssignmentDownloadUrlController {
    constructor(
        private readonly _generateDownloadUrlUseCase: IGenerateTeacherWrittenAssignmentDownloadUrlUseCase,
        private readonly _identifierValidator: IIdentifierValidator,
    ) {}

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

            const { submissionId } = req.params;

            if (
                typeof submissionId !== "string" ||
                !this._identifierValidator.isValid(submissionId)
            ) {
                throw new AppError(
                    "Invalid submission ID",
                    HttpStatusCode.BAD_REQUEST,
                );
            }

            const result = await this._generateDownloadUrlUseCase.execute(
                submissionId,
                req.user.userId,
            );

            res.status(HttpStatusCode.OK).json({
                success: true,
                message: "Submission PDF download URL generated successfully",
                data: result,
            });
        } catch (error) {
            next(error);
        }
    }
}