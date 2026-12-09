import { Request, Response, NextFunction } from "express";

import { IUpdateCouponStatusUseCase } from "../../../application/interfaces/coupon/IUpdateCouponStatusUseCase";

import {
    couponIdParamsSchema,
    updateCouponStatusBodySchema,
} from "../../../shared/schema/coupon/couponSchema";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class UpdateCouponStatusController {
    constructor(
        private readonly _updateCouponStatusUseCase: IUpdateCouponStatusUseCase,
    ) { }

    async handle(
        req: Request,
        res: Response,
        next: NextFunction,
    ): Promise<void> {
        try {
            const { couponId } =
                couponIdParamsSchema.parse(req.params);

            const data =
                updateCouponStatusBodySchema.parse(
                    req.body,
                );

            const coupon =
                await this._updateCouponStatusUseCase.execute(
                    couponId,
                    data,
                );

            res.status(HttpStatusCode.OK).json({
                success: true,
                message: coupon.isActive
                    ? "Coupon activated successfully"
                    : "Coupon deactivated successfully",
                data: coupon,
            });
        } catch (error) {
            next(error);
        }
    }
}