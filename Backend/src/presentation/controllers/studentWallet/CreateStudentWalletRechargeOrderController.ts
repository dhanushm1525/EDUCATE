import {
    Request,
    Response,
    NextFunction,
} from "express";

import { ICreateStudentWalletRechargeOrderUseCase } from "../../../application/interfaces/studentWallet/ICreateStudentWalletRechargeOrderUseCase";

import { createStudentWalletRechargeOrderBodySchema } from "../../../shared/schema/studentWallet/studentWalletRechargeSchema";

import { StudentWalletRechargeStatus } from "../../../shared/enums/StudentWalletRechargeStatus";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

import { AppError } from "../../../shared/errors/AppError";

import { AUTH_MESSAGES } from "../../../shared/messages/authMessages";

export class CreateStudentWalletRechargeOrderController {
    constructor(
        private readonly _createStudentWalletRechargeOrderUseCase: ICreateStudentWalletRechargeOrderUseCase,
    ) { }

    // ============================================
    // HANDLE CREATE RECHARGE ORDER REQUEST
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
                createStudentWalletRechargeOrderBodySchema.parse(
                    req.body,
                );

            // ============================================
            // EXECUTE RECHARGE ORDER USE CASE
            // ============================================

            const result =
                await this._createStudentWalletRechargeOrderUseCase.execute({
                    userId: req.user.userId,

                    amount: body.amount,

                    requestId: body.requestId,
                });

            // ============================================
            // PREVENT CACHING FINANCIAL DATA
            // ============================================

            res.setHeader(
                "Cache-Control",

                "private, no-store",
            );

            // ============================================
            // PREPARE RESPONSE MESSAGE
            // ============================================

            const message =
                result.status ===
                    StudentWalletRechargeStatus.CREDITED
                    ? "Wallet recharge has already been completed"
                    : "Wallet recharge order is ready";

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