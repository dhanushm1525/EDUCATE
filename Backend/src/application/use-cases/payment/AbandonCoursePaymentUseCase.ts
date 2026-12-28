import {
    IAbandonCoursePaymentUseCase,
    AbandonCoursePaymentUseCaseResult,
} from "../../interfaces/payment/IAbandonCoursePaymentUseCase";

import { IPaymentRepository } from "../../../domain/repositories/paymentRepositories/IPaymentRepository";

import { IAbandonCoursePaymentTransaction } from "../../interfaces/services/IAbandonCoursePaymentTransaction";

import { IPaidEnrollmentTransaction } from "../../interfaces/services/IPaidEnrollmentTransaction";

import { CoursePaymentInvestigationService } from "../../services/CoursePaymentInvestigationService";

import { PaymentStatus } from "../../../domain/entities/Payment";

import { RevenueSourceType } from "../../../shared/enums/RevenueSourceType";
import { PaymentMethod } from "../../../shared/enums/PaymentMethod";

import { AppError } from "../../../shared/errors/AppError";
import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class AbandonCoursePaymentUseCase
    implements IAbandonCoursePaymentUseCase {
    constructor(
        private readonly _paymentRepository: IPaymentRepository,

        private readonly _paymentInvestigationService: Pick<
            CoursePaymentInvestigationService,
            "investigate"
        >,

        private readonly _abandonPaymentTransaction:
            IAbandonCoursePaymentTransaction,

        private readonly _paidEnrollmentTransaction:
            IPaidEnrollmentTransaction,
    ) { }

    // ============================================
    // ABANDON COURSE PAYMENT
    // ============================================

    async execute(
        userId: string,

        razorpayOrderId: string,
    ): Promise<AbandonCoursePaymentUseCaseResult> {
        // ============================================
        // VALIDATE RAZORPAY ORDER ID
        // ============================================

        if (
            typeof razorpayOrderId !== "string" ||
            !/^order_[a-zA-Z0-9]+$/.test(razorpayOrderId)
        ) {
            throw new AppError(
                "Invalid Razorpay order ID",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        // ============================================
        // FIND EXISTING PAYMENT
        // ============================================

        const payment =
            await this._paymentRepository
                .findByRazorpayOrderId(
                    razorpayOrderId,
                );

        if (!payment) {
            throw new AppError(
                "Payment record not found",
                HttpStatusCode.NOT_FOUND,
            );
        }

        if (!payment.paymentId) {
            throw new Error(
                "Payment record ID is missing",
            );
        }

        // ============================================
        // VALIDATE OWNERSHIP
        // ============================================

        if (payment.userId !== userId) {
            throw new AppError(
                "You are not authorized to abandon this payment",
                HttpStatusCode.FORBIDDEN,
            );
        }

        // ============================================
        // VALIDATE PAYMENT SOURCE
        // ============================================

        if (
            payment.sourceType !==
            RevenueSourceType.COURSE
        ) {
            throw new AppError(
                "Only course payments are supported",
                HttpStatusCode.CONFLICT,
            );
        }

        // ============================================
        // VALIDATE PAYMENT METHOD
        // ============================================

        if (
            payment.paymentMethod === PaymentMethod.WALLET ||
            !payment.razorpayOrderId ||
            payment.razorpayOrderId !== razorpayOrderId
        ) {
            throw new AppError(
                "Only Razorpay payments can be abandoned",
                HttpStatusCode.CONFLICT,
            );
        }

        // ============================================
        // HANDLE COMPLETED PAYMENT
        // ============================================

        if (payment.status === PaymentStatus.PAID) {
            return {
                status: "paid",
            };
        }

        // ============================================
        // HANDLE ALREADY ABANDONED PAYMENT
        // ============================================

        if (
            payment.status ===
            PaymentStatus.ABANDONED
        ) {
            return {
                status: "abandoned",
            };
        }

        // ============================================
        // VALIDATE PAYMENT STATUS
        // ============================================

        if (
            payment.status !== PaymentStatus.CREATED &&
            payment.status !== PaymentStatus.PROCESSING
        ) {
            return {
                status: "unresolved",

                reason:
                    "Payment is not eligible for abandonment",
            };
        }

        // ============================================
        // INVESTIGATE ACTUAL RAZORPAY PAYMENT
        // ============================================

        const investigation =
            await this._paymentInvestigationService
                .investigate(payment);

        // ============================================
        // HANDLE CAPTURED PAYMENT
        // ============================================

        if (investigation.status === "captured") {
            await this._paidEnrollmentTransaction.execute({
                paymentRecordId:
                    payment.paymentId,

                razorpayPaymentId:
                    investigation.razorpayPaymentId,

                userId,

                courseId:
                    payment.courseId,
            });

            return {
                status: "paid",
            };
        }

        // ============================================
        // HANDLE UNRESOLVED PAYMENT
        // ============================================

        if (investigation.status === "unresolved") {
            return {
                status: "unresolved",

                reason:
                    investigation.reason,
            };
        }

        // ============================================
        // ABANDON UNPAID PAYMENT
        // ============================================

        const result =
            await this._abandonPaymentTransaction.execute({
                paymentRecordId:
                    payment.paymentId,

                userId,

                courseId:
                    payment.courseId,
            });

        if (
            result === "abandoned" ||
            result === "already_abandoned"
        ) {
            return {
                status: "abandoned",
            };
        }

        // ============================================
        // RECHECK IF PAYMENT STATUS CHANGED
        // ============================================

        const latestPayment =
            await this._paymentRepository.findById(
                payment.paymentId,
            );

        if (
            latestPayment?.status === PaymentStatus.PAID
        ) {
            return {
                status: "paid",
            };
        }

        if (
            latestPayment?.status ===
            PaymentStatus.ABANDONED
        ) {
            return {
                status: "abandoned",
            };
        }

        return {
            status: "unresolved",

            reason:
                "Payment status changed during abandonment. Please retry.",
        };
    }
}