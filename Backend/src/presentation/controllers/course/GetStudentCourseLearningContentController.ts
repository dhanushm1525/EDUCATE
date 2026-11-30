import { Request, Response, NextFunction } from "express";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";
import { AppError } from "../../../shared/errors/AppError";

import { IGetStudentCourseLearningContentUseCase } from "../../../application/interfaces/course/IGetStudentCourseLearningContentUseCase";

export class GetStudentCourseLearningContentController {
    constructor(
        private readonly _getStudentCourseLearningContentUseCase: IGetStudentCourseLearningContentUseCase,
    ) { }

    async handle(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            if (!req.user) {
                throw new AppError("Unauthorized", HttpStatusCode.UNAUTHORIZED);
            }

            const courseId = req.params.courseId;

            if (typeof courseId !== "string" || courseId.trim().length === 0) {
                throw new AppError("A valid course ID is required", HttpStatusCode.BAD_REQUEST);
            }

            const learningContent =
                await this._getStudentCourseLearningContentUseCase.execute(
                    courseId,
                    req.user.userId,
                );

            res.status(HttpStatusCode.OK).json({
                success: true,
                message: "Enrolled course learning content fetched successfully",
                data: learningContent,
            });
        } catch (error) {
            next(error);
        }
    }
}