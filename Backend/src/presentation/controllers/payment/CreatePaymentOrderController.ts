import { Request, Response, NextFunction } from "express";

import { ICreatePaymentOrderUseCase } from "../../../application/interfaces/payment/ICreatePaymentOrderUseCase";

import {
    createPaymentOrderParamsSchema,
    createPaymentOrderBodySchema,
} from "../../../shared/schema/payment/paymentSchema";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

import { AppError } from "../../../shared/errors/AppError";

import { AUTH_MESSAGES } from "../../../shared/messages/authMessages";

export class CreatePaymentOrderController {
    constructor(
        private readonly _createPaymentOrderUseCase:
            ICreatePaymentOrderUseCase,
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

            // ============================================
            // PARSE REQUEST
            // ============================================

            const { courseId } =
                createPaymentOrderParamsSchema.parse(
                    req.params,
                );

            const { couponCode } =
                createPaymentOrderBodySchema.parse(
                    req.body,
                );

            // ============================================
            // CREATE PAYMENT ORDER
            // ============================================

            const result =
                await this._createPaymentOrderUseCase.execute(
                    req.user.userId,
                    courseId,
                    couponCode,
                );

            // ============================================
            // RETURN RESPONSE
            // ============================================

            res.status(HttpStatusCode.CREATED).json({
                success: true,
                message: "Payment order created successfully",
                data: result,
            });

        } catch (error) {
            next(error);
        }
    }
}