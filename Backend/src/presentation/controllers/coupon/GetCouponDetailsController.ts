import { Request, Response, NextFunction } from "express";

import { IGetCouponDetailsUseCase } from "../../../application/interfaces/coupon/IGetCouponDetailsUseCase";

import { couponIdParamsSchema } from "../../../shared/schema/coupon/couponSchema";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class GetCouponDetailsController {
    constructor(
        private readonly _getCouponDetailsUseCase: IGetCouponDetailsUseCase,
    ) { }

    async handle(
        req: Request,
        res: Response,
        next: NextFunction,
    ): Promise<void> {
        try {
            const { couponId } =
                couponIdParamsSchema.parse(req.params);

            const coupon =
                await this._getCouponDetailsUseCase.execute(
                    couponId,
                );

            res.status(HttpStatusCode.OK).json({
                success: true,
                data: coupon,
            });
        } catch (error) {
            next(error);
        }
    }
}