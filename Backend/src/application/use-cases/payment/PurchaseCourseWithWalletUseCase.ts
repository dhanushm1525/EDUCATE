import { IPurchaseCourseWithWalletUseCase } from "../../interfaces/payment/IPurchaseCourseWithWalletUseCase";

import {
    IWalletCourseEnrollmentTransaction,
    WalletCourseEnrollmentInput,
    WalletCourseEnrollmentResult,
    ExistingCoursePaymentError,
} from "../../interfaces/services/IWalletCourseEnrollmentTransaction";

import { IAbandonCoursePaymentUseCase } from "../../interfaces/payment/IAbandonCoursePaymentUseCase";

import { IPaymentRepository } from "../../../domain/repositories/paymentRepositories/IPaymentRepository";

import { PaymentStatus } from "../../../domain/entities/Payment";

import { PaymentMethod } from "../../../shared/enums/PaymentMethod";

import { RevenueSourceType } from "../../../shared/enums/RevenueSourceType";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class PurchaseCourseWithWalletUseCase
    implements IPurchaseCourseWithWalletUseCase {
    constructor(
        private readonly _walletCourseEnrollmentTransaction:
            IWalletCourseEnrollmentTransaction,

        private readonly _paymentRepository:
            IPaymentRepository,

        private readonly _abandonCoursePaymentUseCase:
            IAbandonCoursePaymentUseCase,
    ) { }

    // ============================================
    // PURCHASE COURSE WITH WALLET
    // ============================================

    async execute(
        input: WalletCourseEnrollmentInput,
    ): Promise<WalletCourseEnrollmentResult> {
        try {
            return await this._walletCourseEnrollmentTransaction.execute(
                input,
            );
        } catch (error: unknown) {
            // Resolve only existing payment conflicts.
            // Preserve all other purchase errors.

            if (!(error instanceof ExistingCoursePaymentError)) {
                throw error;
            }
        }

        // ============================================
        // RESOLVE EXISTING RAZORPAY CHECKOUTS
        // ============================================

        await this.resolveExistingPayments(
            input.userId.toLowerCase(),

            input.courseId.toLowerCase(),
        );

        // ============================================
        // RETRY WALLET PURCHASE ONCE
        // ============================================

        return this._walletCourseEnrollmentTransaction.execute(
            input,
        );
    }

    // ============================================
    // RESOLVE EXISTING PAYMENTS
    // ============================================

    private async resolveExistingPayments(
        userId: string,

        courseId: string,
    ): Promise<void> {
        const payments =
            await this._paymentRepository.findByUserId(
                userId,
            );

        // ============================================
        // FIND PAYMENTS FOR THE REQUESTED COURSE
        // ============================================

        const coursePayments = payments.filter(
            (payment) =>
                payment.sourceType ===
                RevenueSourceType.COURSE &&

                payment.courseId === courseId,
        );

        // Do not abandon other checkouts when a
        // completed purchase already exists.

        if (
            coursePayments.some(
                (payment) =>
                    payment.status === PaymentStatus.PAID,
            )
        ) {
            throw new AppError(
                "A completed payment already exists for this course. Please refresh the page.",
                HttpStatusCode.CONFLICT,
            );
        }

        // ============================================
        // FIND UNRESOLVED RAZORPAY COURSE PAYMENTS
        // ============================================

        const existingPayments = coursePayments.filter(
            (payment) =>
                payment.paymentMethod !==
                PaymentMethod.WALLET &&

                (
                    payment.status === PaymentStatus.CREATED ||
                    payment.status === PaymentStatus.PROCESSING
                ),
        );

        if (existingPayments.length === 0) {
            throw new ExistingCoursePaymentError();
        }

        // ============================================
        // RESOLVE EACH EXISTING PAYMENT
        // ============================================

        for (const payment of existingPayments) {
            if (!payment.razorpayOrderId) {
                throw new ExistingCoursePaymentError();
            }

            const result =
                await this._abandonCoursePaymentUseCase.execute(
                    userId,

                    payment.razorpayOrderId,
                );

            // ============================================
            // PAYMENT WAS ALREADY SUCCESSFUL
            // ============================================

            if (result.status === "paid") {
                throw new AppError(
                    "Your course purchase has already been completed through Razorpay. Please refresh the page.",
                    HttpStatusCode.CONFLICT,
                );
            }

            // ============================================
            // PAYMENT COULD NOT BE RESOLVED
            // ============================================

            if (result.status === "unresolved") {
                throw new AppError(
                    "Your existing Razorpay payment could not be resolved. Please try again later.",
                    HttpStatusCode.CONFLICT,
                );
            }
        }
    }
}