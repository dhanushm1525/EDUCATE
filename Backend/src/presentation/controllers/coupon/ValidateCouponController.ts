import { Request, Response, NextFunction } from "express";

import { IValidateCouponUseCase } from "../../../application/interfaces/coupon/IValidateCouponUseCase";

import { validateCouponBodySchema } from "../../../shared/schema/coupon/couponSchema";

import { AppError } from "../../../shared/errors/AppError";
import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";
import { AUTH_MESSAGES } from "../../../shared/messages/authMessages";

export class ValidateCouponController {
    constructor(
        private readonly _validateCouponUseCase: IValidateCouponUseCase,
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

            const data =
                validateCouponBodySchema.parse(req.body);

            const result =
                await this._validateCouponUseCase.execute(
                    req.user.userId,
                    data,
                );

            res.status(HttpStatusCode.OK).json({
                success: true,
                message: "Coupon validated successfully",
                data: result,
            });
        } catch (error) {
            next(error);
        }
    }
}