import { Request, Response, NextFunction } from "express";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";
import { AppError } from "../../../shared/errors/AppError";

import { IGetStudentCourseUseCase } from "../../../application/interfaces/course/IGetStudentCourseUseCase";
import { ICourseResponseService } from "../../../application/interfaces/course/ICourseResponseService";

export class GetStudentCourseController {
    constructor(
        private readonly _getStudentCourseUseCase: IGetStudentCourseUseCase,
        private readonly _courseResponseService: ICourseResponseService,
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

            const course = await this._getStudentCourseUseCase.execute(
                courseId,
                req.user.userId,
            );

            const responseData = await this._courseResponseService.toDTO(course);

            res.status(HttpStatusCode.OK).json({
                success: true,
                message: "Enrolled course fetched successfully",
                data: responseData,
            });
        } catch (error) {
            next(error);
        }
    }
}