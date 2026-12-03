
import { Request, Response, NextFunction } from "express";

import { IReviewWrittenAssignmentSubmissionUseCase } from "../../../application/interfaces/writtenAssignment/IReviewWrittenAssignmentSubmissionUseCase";
import { IIdentifierValidator } from "../../../application/interfaces/services/IIdentifierValidator";

import { WrittenAssignmentSubmissionStatus } from "../../../domain/entities/WrittenAssignmentSubmission";

import { AppError } from "../../../shared/errors/AppError";
import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";
import { AUTH_MESSAGES } from "../../../shared/messages/authMessages";

export class ReviewWrittenAssignmentSubmissionController {
    constructor(
        private readonly _reviewUseCase: IReviewWrittenAssignmentSubmissionUseCase,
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

            const {
                marksAwarded,
                teacherFeedback,
                decision,
            } = req.body ?? {};

            if (
                typeof marksAwarded !== "number" ||
                typeof teacherFeedback !== "string" ||
                (
                    decision !== WrittenAssignmentSubmissionStatus.APPROVED &&
                    decision !== WrittenAssignmentSubmissionStatus.NEEDS_REVISION
                )
            ) {
                throw new AppError(
                    "Invalid written assignment review details",
                    HttpStatusCode.BAD_REQUEST,
                );
            }

            const result = await this._reviewUseCase.execute(
                submissionId,
                req.user.userId,
                {
                    marksAwarded,
                    teacherFeedback,
                    decision,
                },
            );

            res.status(HttpStatusCode.OK).json({
                success: true,
                message: "Written assignment submission reviewed successfully",
                data: result,
            });
        } catch (error) {
            next(error);
        }
    }
}
