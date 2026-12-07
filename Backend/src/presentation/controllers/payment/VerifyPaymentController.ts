
import { Request, Response, NextFunction } from "express";

import { IVerifyPaymentUseCase } from "../../../application/interfaces/payment/IVerifyPaymentUseCase";
import { VerifyPaymentInput } from "../../../application/interfaces/payment/IVerifyPaymentUseCase";

import { AppError } from "../../../shared/errors/AppError";
import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class VerifyPaymentController {
    constructor(
        private readonly _verifyPaymentUseCase: IVerifyPaymentUseCase,
    ) { }

    async handle(
        req: Request,
        res: Response,
        next: NextFunction,
    ): Promise<void> {
        try {
            if (!req.user) {
                throw new AppError("Unauthorized", HttpStatusCode.UNAUTHORIZED);
            }

            const {
                razorpayOrderId,
                razorpayPaymentId,
                razorpaySignature,
            } = req.body as VerifyPaymentInput;

            if (
                typeof razorpayOrderId !== "string" ||
                !razorpayOrderId.trim() ||
                typeof razorpayPaymentId !== "string" ||
                !razorpayPaymentId.trim() ||
                typeof razorpaySignature !== "string" ||
                !razorpaySignature.trim()
            ) {
                throw new AppError(
                    "Valid Razorpay payment details are required",
                    HttpStatusCode.BAD_REQUEST,
                );
            }

            const result = await this._verifyPaymentUseCase.execute(
                req.user.userId,
                {
                    razorpayOrderId,
                    razorpayPaymentId,
                    razorpaySignature,
                },
            );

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
