import { Request, Response, NextFunction } from "express";

import { IAddToWishlistUseCase } from "../../../application/interfaces/wishlist/IAddToWishlistUseCase";

import { wishlistParamsSchema } from "../../../shared/schema/wishlist/wishlistSchema";

import { AppError } from "../../../shared/errors/AppError";
import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";
import { AUTH_MESSAGES } from "../../../shared/messages/authMessages";

export class AddToWishlistController {
    constructor(
        private readonly _addToWishlistUseCase: IAddToWishlistUseCase,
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

            const wishlist =
                await this._addToWishlistUseCase.execute(
                    req.user.userId,
                    courseId,
                );

            res.status(HttpStatusCode.CREATED).json({
                success: true,
                message: "Course added to wishlist successfully",
                data: wishlist,
            });
        } catch (error) {
            next(error);
        }
    }
}