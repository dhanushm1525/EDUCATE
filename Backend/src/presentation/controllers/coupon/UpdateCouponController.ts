import { Request, Response, NextFunction } from "express";

import { IUpdateCouponUseCase } from "../../../application/interfaces/coupon/IUpdateCouponUseCase";

import {
    couponIdParamsSchema,
    updateCouponBodySchema,
} from "../../../shared/schema/coupon/couponSchema";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class UpdateCouponController {
    constructor(
        private readonly _updateCouponUseCase: IUpdateCouponUseCase,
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
                updateCouponBodySchema.parse(req.body);

            const coupon =
                await this._updateCouponUseCase.execute(
                    couponId,
                    data,
                );

            res.status(HttpStatusCode.OK).json({
                success: true,
                message: "Coupon updated successfully",
                data: coupon,
            });
        } catch (error) {
            next(error);
        }
    }
}