import { Request, Response, NextFunction } from "express";

import { IGetCouponsUseCase } from "../../../application/interfaces/coupon/IGetCouponsUseCase";

import { couponListQuerySchema } from "../../../shared/schema/coupon/couponSchema";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class GetCouponsController {
    constructor(
        private readonly _getCouponsUseCase: IGetCouponsUseCase,
    ) { }

    async handle(
        req: Request,
        res: Response,
        next: NextFunction,
    ): Promise<void> {
        try {
            const query = couponListQuerySchema.parse(
                req.query,
            );

            const result =
                await this._getCouponsUseCase.execute(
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