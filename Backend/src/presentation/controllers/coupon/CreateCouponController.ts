import { Request, Response, NextFunction } from "express";

import { ICreateCouponUseCase } from "../../../application/interfaces/coupon/ICreateCouponUseCase";

import { createCouponBodySchema } from "../../../shared/schema/coupon/couponSchema";

import { AppError } from "../../../shared/errors/AppError";
import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";
import { AUTH_MESSAGES } from "../../../shared/messages/authMessages";

export class CreateCouponController {
    constructor(
        private readonly _createCouponUseCase: ICreateCouponUseCase,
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

            const data = createCouponBodySchema.parse(
                req.body,
            );

            const coupon =
                await this._createCouponUseCase.execute(
                    req.user.userId,
                    data,
                );

            res.status(HttpStatusCode.CREATED).json({
                success: true,
                message: "Coupon created successfully",
                data: coupon,
            });
        } catch (error) {
            next(error);
        }
    }
}