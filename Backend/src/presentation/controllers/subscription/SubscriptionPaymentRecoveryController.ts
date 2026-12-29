import {
    Request,
    Response,
    NextFunction,
} from "express";

import { ISubscriptionPaymentRecoveryUseCase } from "../../../application/interfaces/subscription/ISubscriptionPaymentRecoveryUseCase";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

// ============================================
// SUBSCRIPTION PAYMENT RECOVERY CONTROLLER
// ============================================

export class SubscriptionPaymentRecoveryController {
    constructor(
        private readonly _useCase:
            ISubscriptionPaymentRecoveryUseCase,
    ) { }

    // ============================================
    // LIST PAYMENT HISTORY
    // ============================================

    async list(
        req: Request,

        res: Response,

        next: NextFunction,
    ): Promise<void> {
        try {
            if (!req.user) {
                throw new AppError(
                    "Unauthorized",

                    HttpStatusCode.UNAUTHORIZED,
                );
            }

            const { page, limit } = req.query;

            if (
                (
                    page !== undefined &&
                    typeof page !== "string"
                ) ||
                (
                    limit !== undefined &&
                    typeof limit !== "string"
                )
            ) {
                throw new AppError(
                    "Invalid payment history query",

                    HttpStatusCode.BAD_REQUEST,
                );
            }

            const result =
                await this._useCase.list(
                    req.user.userId,

                    page === undefined
                        ? 1
                        : Number(page),

                    limit === undefined
                        ? 10
                        : Number(limit),
                );

            res.status(HttpStatusCode.OK).json({
                success: true,

                message:
                    "Subscription payments retrieved successfully",

                data: result,
            });
        } catch (error) {
            next(error);
        }
    }

    // ============================================
    // REFRESH EXISTING PAYMENT
    // ============================================

    async refresh(
        req: Request,

        res: Response,

        next: NextFunction,
    ): Promise<void> {
        try {
            if (!req.user) {
                throw new AppError(
                    "Unauthorized",

                    HttpStatusCode.UNAUTHORIZED,
                );
            }

            const { paymentId } = req.params;

            if (typeof paymentId !== "string") {
                throw new AppError(
                    "Invalid subscription payment ID",

                    HttpStatusCode.BAD_REQUEST,
                );
            }

            const result =
                await this._useCase.refresh(
                    req.user.userId,

                    paymentId,
                );

            const message =
                result.status === "paid"
                    ? "Subscription payment completed"
                    : result.status === "cancelled"
                        ? "Subscription checkout cancelled"
                        : result.status === "refunded"
                            ? "Subscription payment refunded successfully"
                            : result.status === "pending"
                                ? "Payment has not been confirmed yet"
                                : "Payment requires further reconciliation";

            res.status(HttpStatusCode.OK).json({
                success: true,

                message,

                data: result,
            });
        } catch (error) {
            next(error);
        }
    }

    // ============================================
    // CANCEL SUBSCRIPTION CHECKOUT
    // ============================================

    async cancel(
        req: Request,

        res: Response,

        next: NextFunction,
    ): Promise<void> {
        try {
            if (!req.user) {
                throw new AppError(
                    "Unauthorized",

                    HttpStatusCode.UNAUTHORIZED,
                );
            }

            const { paymentId } = req.params;

            if (typeof paymentId !== "string") {
                throw new AppError(
                    "Invalid subscription payment ID",

                    HttpStatusCode.BAD_REQUEST,
                );
            }

            const result =
                await this._useCase.cancel(
                    req.user.userId,

                    paymentId,
                );

            const message =
                result.status === "cancelled"
                    ? "Subscription checkout cancelled successfully"
                    : result.status === "paid"
                        ? "Subscription payment has already been completed"
                        : result.status === "refunded"
                            ? "Subscription payment has already been refunded"
                            : "Payment could not be safely cancelled. Please refresh.";

            res.status(HttpStatusCode.OK).json({
                success: true,

                message,

                data: result,
            });
        } catch (error) {
            next(error);
        }
    }
}