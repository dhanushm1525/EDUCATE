
import { Request, Response, NextFunction } from "express";

import { ICreateWrittenAssignmentUseCase } from "../../../application/interfaces/writtenAssignment/ICreateWrittenAssignmentUseCase";
import { IIdentifierValidator } from "../../../application/interfaces/services/IIdentifierValidator";

import { WrittenAssignmentResponseMapper } from "../../../application/mappers/WrittenAssignmentResponseMapper";

import { AppError } from "../../../shared/errors/AppError";
import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";
import { AUTH_MESSAGES } from "../../../shared/messages/authMessages";

export class CreateWrittenAssignmentController {
    constructor(
        private readonly _createWrittenAssignmentUseCase: ICreateWrittenAssignmentUseCase,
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

            const { lessonId } = req.params;

            if (Array.isArray(lessonId) || !lessonId) {
                throw new AppError(
                    "Invalid lesson ID",
                    HttpStatusCode.BAD_REQUEST,
                );
            }

            if (!this._identifierValidator.isValid(lessonId)) {
                throw new AppError(
                    "Invalid lesson ID",
                    HttpStatusCode.BAD_REQUEST,
                );
            }

            const writtenAssignment = await this._createWrittenAssignmentUseCase.execute(
                {
                    ...req.body,
                    lessonId,
                },
                req.user.userId,
            );

            res.status(HttpStatusCode.CREATED).json({
                success: true,
                message: "Written assignment created successfully",
                data: WrittenAssignmentResponseMapper.toDTO(writtenAssignment),
            });
        } catch (error) {
            next(error);
        }
    }
}
