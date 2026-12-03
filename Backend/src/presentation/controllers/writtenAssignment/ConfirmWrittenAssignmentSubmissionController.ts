
import { Request, Response, NextFunction } from "express";

import { IConfirmWrittenAssignmentSubmissionUseCase } from "../../../application/interfaces/writtenAssignment/IConfirmWrittenAssignmentSubmissionUseCase";
import { IIdentifierValidator } from "../../../application/interfaces/services/IIdentifierValidator";

import { AppError } from "../../../shared/errors/AppError";
import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";
import { AUTH_MESSAGES } from "../../../shared/messages/authMessages";

export class ConfirmWrittenAssignmentSubmissionController {
    constructor(
        private readonly _confirmWrittenAssignmentSubmissionUseCase: IConfirmWrittenAssignmentSubmissionUseCase,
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

            const { fileKey } = req.body ?? {};

            if (typeof fileKey !== "string" || !fileKey.trim()) {
                throw new AppError(
                    "Submission file key is required",
                    HttpStatusCode.BAD_REQUEST,
                );
            }

            const result =
                await this._confirmWrittenAssignmentSubmissionUseCase.execute(
                    writtenAssignmentId,
                    req.user.userId,
                    { fileKey },
                );

            res.status(HttpStatusCode.CREATED).json({
                success: true,
                message: "Written assignment submitted successfully",
                data: result,
            });
        } catch (error) {
            next(error);
        }
    }
}
