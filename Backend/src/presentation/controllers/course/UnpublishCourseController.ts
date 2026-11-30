
import { Request, Response, NextFunction } from "express";

import { IUnpublishCourseUseCase } from "../../../application/interfaces/course/IUnpublishCourseUseCase";
import { ICourseResponseService } from "../../../application/interfaces/course/ICourseResponseService";

import { AppError } from "../../../shared/errors/AppError";
import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";
import { AUTH_MESSAGES } from "../../../shared/messages/authMessages";

export class UnpublishCourseController {
    constructor(
        private readonly _unpublishCourseUseCase: IUnpublishCourseUseCase,
        private readonly _courseResponseService: ICourseResponseService,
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
                throw new AppError("A valid course ID is required", HttpStatusCode.BAD_REQUEST);
            }

            const course = await this._unpublishCourseUseCase.execute(
                courseId,
                req.user.userId,
                req.user.role,
            );

            const responseData = await this._courseResponseService.toDTO(course);

            res.status(HttpStatusCode.OK).json({
                success: true,
                message: "Course unpublished successfully",
                data: responseData,
            });
        } catch (error) {
            next(error);
        }
    }
}
