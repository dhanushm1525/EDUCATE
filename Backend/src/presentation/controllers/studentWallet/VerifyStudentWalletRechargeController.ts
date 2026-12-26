import {
    Request,
    Response,
    NextFunction,
} from "express";

import { IVerifyStudentWalletRechargeUseCase } from "../../../application/interfaces/studentWallet/IVerifyStudentWalletRechargeUseCase";

import { verifyStudentWalletRechargeBodySchema } from "../../../shared/schema/studentWallet/studentWalletRechargeSchema";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

import { AppError } from "../../../shared/errors/AppError";

import { AUTH_MESSAGES } from "../../../shared/messages/authMessages";

export class VerifyStudentWalletRechargeController {
    constructor(
        private readonly _verifyStudentWalletRechargeUseCase: IVerifyStudentWalletRechargeUseCase,
    ) { }

    // ============================================
    // HANDLE RECHARGE PAYMENT VERIFICATION
    // ============================================

    async handle(
        req: Request,

        res: Response,

        next: NextFunction,
    ): Promise<void> {
        try {
            // ============================================
            // VERIFY AUTHENTICATED USER
            // ============================================

            if (!req.user) {
                throw new AppError(
                    AUTH_MESSAGES.AUTHENTICATION_REQUIRED,

                    HttpStatusCode.UNAUTHORIZED,
                );
            }

            // ============================================
            // PARSE AND VALIDATE REQUEST BODY
            // ============================================

            const body =
                verifyStudentWalletRechargeBodySchema.parse(
                    req.body,
                );

            // ============================================
            // EXECUTE PAYMENT VERIFICATION USE CASE
            // ============================================

            const result =
                await this._verifyStudentWalletRechargeUseCase.execute({
                    userId: req.user.userId,

                    rechargeId: body.rechargeId,

                    razorpayOrderId: body.razorpayOrderId,

                    razorpayPaymentId: body.razorpayPaymentId,

                    razorpaySignature: body.razorpaySignature,
                });

            // ============================================
            // PREVENT CACHING FINANCIAL DATA
            // ============================================

            res.setHeader(
                "Cache-Control",

                "private, no-store",
            );

            // ============================================
            // PREPARE SUCCESS MESSAGE
            // ============================================

            const message = result.alreadyCredited
                ? "Wallet recharge has already been completed"
                : "Wallet recharged successfully";

            // ============================================
            // RETURN SUCCESS RESPONSE
            // ============================================

            res.status(HttpStatusCode.OK).json({
                success: true,

                message,

                data: result,
            });
        } catch (error: unknown) {
            next(error);
        }
    }
}