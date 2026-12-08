import { Request, Response, NextFunction } from "express";

import { IRemoveFromWishlistUseCase } from "../../../application/interfaces/wishlist/IRemoveFromWishlistUseCase";

import { wishlistParamsSchema } from "../../../shared/schema/wishlist/wishlistSchema";

import { AppError } from "../../../shared/errors/AppError";
import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";
import { AUTH_MESSAGES } from "../../../shared/messages/authMessages";

export class RemoveFromWishlistController {
    constructor(
        private readonly _removeFromWishlistUseCase: IRemoveFromWishlistUseCase,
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

            const { courseId } =
                wishlistParamsSchema.parse(req.params);

            await this._removeFromWishlistUseCase.execute(
                req.user.userId,
                courseId,
            );

            res.status(HttpStatusCode.OK).json({
                success: true,
                message: "Course removed from wishlist successfully",
            });
        } catch (error) {
            next(error);
        }
    }
}