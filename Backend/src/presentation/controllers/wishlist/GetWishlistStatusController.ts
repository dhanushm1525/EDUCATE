import { Request, Response, NextFunction } from "express";

import { IGetWishlistStatusUseCase } from "../../../application/interfaces/wishlist/IGetWishlistStatusUseCase";

import { wishlistParamsSchema } from "../../../shared/schema/wishlist/wishlistSchema";

import { AppError } from "../../../shared/errors/AppError";
import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";
import { AUTH_MESSAGES } from "../../../shared/messages/authMessages";

export class GetWishlistStatusController {
    constructor(
        private readonly _getWishlistStatusUseCase: IGetWishlistStatusUseCase,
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

            const { courseId } =
                wishlistParamsSchema.parse(req.params);

            const status =
                await this._getWishlistStatusUseCase.execute(
                    req.user.userId,
                    courseId,
                );

            res.status(HttpStatusCode.OK).json({
                success: true,
                data: status,
            });
        } catch (error) {
            next(error);
        }
    }
}