import { Request, Response, NextFunction } from "express";

import { IGenerateWrittenAssignmentUploadUrlUseCase } from "../../../application/interfaces/writtenAssignment/IGenerateWrittenAssignmentUploadUrlUseCase";

import { IIdentifierValidator } from "../../../application/interfaces/services/IIdentifierValidator";

import { AppError } from "../../../shared/errors/AppError";
import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";
import { AUTH_MESSAGES } from "../../../shared/messages/authMessages";

export class GenerateWrittenAssignmentUploadUrlController {
    constructor(
        private readonly _generateWrittenAssignmentUploadUrlUseCase: IGenerateWrittenAssignmentUploadUrlUseCase,
        private readonly _identifierValidator: IIdentifierValidator,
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

            const { fileName, contentType } = req.body ?? {};

            if (
                typeof fileName !== "string" ||
                typeof contentType !== "string"
            ) {
                throw new AppError(
                    "File name and content type are required",
                    HttpStatusCode.BAD_REQUEST,
                );
            }

            const result =
                await this._generateWrittenAssignmentUploadUrlUseCase.execute(
                    writtenAssignmentId,
                    req.user.userId,
                    { fileName, contentType },
                );

            res.status(HttpStatusCode.OK).json({
                success: true,
                message: "Written assignment upload URL generated successfully",
                data: result,
            });
        } catch (error) {
            next(error);
        }
    }
}