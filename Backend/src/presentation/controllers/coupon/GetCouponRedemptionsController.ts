import { Request, Response, NextFunction } from "express";

import { IGetCouponRedemptionsUseCase } from "../../../application/interfaces/coupon/IGetCouponRedemptionsUseCase";

import {
    couponIdParamsSchema,
    couponRedemptionListQuerySchema,
} from "../../../shared/schema/coupon/couponSchema";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class GetCouponRedemptionsController {
    constructor(
        private readonly _getCouponRedemptionsUseCase: IGetCouponRedemptionsUseCase,
    ) { }

    async handle(
        req: Request,
        res: Response,
        next: NextFunction,
    ): Promise<void> {
        try {
            const { couponId } =
                couponIdParamsSchema.parse(req.params);

            const query =
                couponRedemptionListQuerySchema.parse(
                    req.query,
                );

            const result =
                await this._getCouponRedemptionsUseCase.execute(
                    couponId,
                    query,
                );

            res.status(HttpStatusCode.OK).json({
                success: true,
                data: result,
            });
        } catch (error) {
            next(error);
        }
    }
}