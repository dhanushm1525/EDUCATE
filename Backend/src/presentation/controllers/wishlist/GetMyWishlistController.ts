import { Request, Response, NextFunction } from "express";

import { IGetMyWishlistUseCase } from "../../../application/interfaces/wishlist/IGetMyWishlistUseCase";

import { AppError } from "../../../shared/errors/AppError";
import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";
import { AUTH_MESSAGES } from "../../../shared/messages/authMessages";

export class GetMyWishlistController {
    constructor(
        private readonly _getMyWishlistUseCase: IGetMyWishlistUseCase,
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

            const wishlist =
                await this._getMyWishlistUseCase.execute(
                    req.user.userId,
                );

            res.status(HttpStatusCode.OK).json({
                success: true,
                data: wishlist,
            });
        } catch (error) {
            next(error);
        }
    }
}