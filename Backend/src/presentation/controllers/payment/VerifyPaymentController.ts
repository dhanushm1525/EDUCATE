import { Request, Response, NextFunction } from "express";

import { IVerifyPaymentUseCase } from "../../../application/interfaces/payment/IVerifyPaymentUseCase";

import { verifyPaymentBodySchema } from "../../../shared/schema/payment/paymentSchema";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

import { AUTH_MESSAGES } from "../../../shared/messages/authMessages";

export class VerifyPaymentController {
    constructor(
        private readonly _verifyPaymentUseCase:
            IVerifyPaymentUseCase,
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
            // VALIDATE REQUEST
            // ============================================

            const input =
                verifyPaymentBodySchema.parse(
                    req.body,
                );

            // ============================================
            // VERIFY PAYMENT
            // ============================================

            const result =
                await this._verifyPaymentUseCase.execute(
                    req.user.userId,
                    input,
                );

            // ============================================
            // RETURN RESPONSE
            // ============================================

            res.status(HttpStatusCode.OK).json({
                success: true,

                message: result.alreadyCompleted
                    ? "Payment was already verified"
                    : "Payment verified and enrollment activated successfully",

                data: result,
            });

        } catch (error) {
            next(error);
        }
    }
}