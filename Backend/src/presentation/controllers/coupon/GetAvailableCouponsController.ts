import { Request, Response, NextFunction } from "express";

import { IGetAvailableCouponsUseCase } from "../../../application/interfaces/coupon/IGetAvailableCouponsUseCase";

import { availableCouponParamsSchema } from "../../../shared/schema/coupon/couponSchema";

import { AppError } from "../../../shared/errors/AppError";
import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";
import { AUTH_MESSAGES } from "../../../shared/messages/authMessages";

export class GetAvailableCouponsController {
    constructor(
        private readonly _getAvailableCouponsUseCase: IGetAvailableCouponsUseCase,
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
                availableCouponParamsSchema.parse(
                    req.params,
                );

            const result =
                await this._getAvailableCouponsUseCase
                    .execute(
                        req.user.userId,
                        courseId,
                    );

            res.setHeader(
                "Cache-Control",
                "private, no-store",
            );

            res.status(HttpStatusCode.OK).json({
                success: true,
                message: "Available coupons fetched successfully",
                data: result,
            });
        } catch (error) {
            next(error);
        }
    }
}