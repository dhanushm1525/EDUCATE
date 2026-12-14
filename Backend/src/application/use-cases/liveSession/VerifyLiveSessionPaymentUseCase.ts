import {
    IVerifyLiveSessionPaymentUseCase,
    VerifyLiveSessionPaymentInput,
} from "../../interfaces/liveSession/IVerifyLiveSessionPaymentUseCase";
import { IPaymentRepository } from "../../../domain/repositories/paymentRepositories/IPaymentRepository";
import { IPaymentVerificationGateway } from "../../interfaces/services/IPaymentVerificationGateway";
import { ILiveSessionPaymentInvestigationService } from "../../interfaces/services/ILiveSessionPaymentInvestigationService";
import {
    ILiveSessionPaymentConfirmationTransaction,
    ConfirmLiveSessionPaymentInput,
    ConfirmLiveSessionPaymentResult,
} from "../../interfaces/services/ILiveSessionPaymentConfirmationTransaction";
import { ILiveSessionRefundProcessingService } from "../../interfaces/services/ILiveSessionRefundProcessingService";
import { PaymentStatus } from "../../../domain/entities/Payment";
import { RevenueSourceType } from "../../../shared/enums/RevenueSourceType";
import { RefundStatus } from "../../../shared/enums/RefundStatus";
import { AppError } from "../../../shared/errors/AppError";
import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class VerifyLiveSessionPaymentUseCase
    implements IVerifyLiveSessionPaymentUseCase {
    constructor(
        private readonly _paymentRepository: IPaymentRepository,
        private readonly _paymentGateway: IPaymentVerificationGateway,
        private readonly _paymentInvestigationService: ILiveSessionPaymentInvestigationService,
        private readonly _confirmationTransaction: ILiveSessionPaymentConfirmationTransaction,
        private readonly _refundProcessingService: ILiveSessionRefundProcessingService,
    ) {}

    async execute(
        input: VerifyLiveSessionPaymentInput,
    ): Promise<ConfirmLiveSessionPaymentResult> {
        // ============================================
        // FIND PAYMENT
        // ============================================
        const payment = await this._paymentRepository.findByRazorpayOrderId(
            input.razorpayOrderId,
        );

        if (!payment || !payment.paymentId) {
            throw new AppError("Payment not found", HttpStatusCode.NOT_FOUND);
        }

        // ============================================
        // VALIDATE PAYMENT OWNERSHIP
        // ============================================
        const userId = input.userId.toLowerCase();
        const bookingId = input.bookingId.toLowerCase();

        if (payment.userId !== userId) {
            throw new AppError(
                "You are not authorized to verify this payment",
                HttpStatusCode.FORBIDDEN,
            );
        }

        // ============================================
        // VALIDATE PAYMENT SOURCE
        // ============================================
        if (payment.sourceType !== RevenueSourceType.LIVE_CLASS) {
            throw new AppError(
                "Invalid live session payment source",
                HttpStatusCode.CONFLICT,
            );
        }

        if (payment.bookingId !== bookingId) {
            throw new AppError(
                "Payment does not belong to this booking",
                HttpStatusCode.CONFLICT,
            );
        }

        // ============================================
        // VERIFY RAZORPAY SIGNATURE
        // ============================================
        const signatureValid = this._paymentGateway.verifyPaymentSignature(
            payment.razorpayOrderId,
            input.razorpayPaymentId,
            input.razorpaySignature,
        );

        if (!signatureValid) {
            throw new AppError(
                "Invalid payment signature",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        // ============================================
        // VALIDATE PAYMENT DETAILS
        // ============================================
        if (
            payment.razorpayPaymentId &&
            payment.razorpayPaymentId !== input.razorpayPaymentId
        ) {
            throw new AppError(
                "Payment is linked to another gateway payment",
                HttpStatusCode.CONFLICT,
            );
        }

        if (
            payment.currency !== "INR" ||
            !Number.isSafeInteger(payment.amount) ||
            payment.amount <= 0
        ) {
            throw new AppError(
                "Invalid payment amount or currency",
                HttpStatusCode.CONFLICT,
            );
        }

        const confirmationInput: ConfirmLiveSessionPaymentInput = {
            paymentRecordId: payment.paymentId,
            userId,
            razorpayOrderId: payment.razorpayOrderId,
            razorpayPaymentId: input.razorpayPaymentId,
            amount: payment.amount,
            currency: "INR",
        };

        // ============================================
        // HANDLE ALREADY PROCESSED PAYMENTS
        // ============================================
        if (
            payment.status === PaymentStatus.PAID ||
            payment.status === PaymentStatus.REFUNDED
        ) {
            if (
                payment.razorpayPaymentId !== input.razorpayPaymentId ||
                !payment.paidAt
            ) {
                throw new AppError(
                    "Inconsistent completed payment",
                    HttpStatusCode.CONFLICT,
                );
            }

            return this.confirmAndProcessRefund(confirmationInput);
        }

        // ============================================
        // VALIDATE PAYMENT ELIGIBILITY
        // ============================================
        if (
            payment.status !== PaymentStatus.CREATED &&
            payment.status !== PaymentStatus.PROCESSING
        ) {
            throw new AppError(
                "Payment is not eligible for verification",
                HttpStatusCode.CONFLICT,
            );
        }

        // ============================================
        // INVESTIGATE GATEWAY PAYMENT
        // ============================================
        const investigation = await this._paymentInvestigationService.investigate({
            paymentId: payment.paymentId,
        });

        if (
            investigation.status !== "investigated" ||
            investigation.paymentId !== payment.paymentId ||
            investigation.razorpayOrderId !== payment.razorpayOrderId
        ) {
            throw new AppError(
                "Unable to verify live session payment",
                HttpStatusCode.CONFLICT,
            );
        }

        const { outcome } = investigation;

        // ============================================
        // VALIDATE CAPTURED PAYMENT
        // ============================================
        if (outcome.status !== "captured") {
            if (
                outcome.status === "pending" ||
                outcome.status === "no_payment_observed"
            ) {
                throw new AppError(
                    "Payment has not been captured yet",
                    HttpStatusCode.CONFLICT,
                );
            }

            throw new AppError(
                "Payment requires further investigation",
                HttpStatusCode.CONFLICT,
            );
        }

        if (
            outcome.razorpayPaymentId !== input.razorpayPaymentId ||
            outcome.amount !== payment.amount ||
            outcome.currency !== payment.currency
        ) {
            throw new AppError(
                "Verified payment details do not match",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        // ============================================
        // CONFIRM PAYMENT AND HANDLE REFUND
        // ============================================
        return this.confirmAndProcessRefund(confirmationInput);
    }

    // ============================================
    // CONFIRM PAYMENT AND PROCESS REQUIRED REFUND
    // ============================================
    private async confirmAndProcessRefund(
        input: ConfirmLiveSessionPaymentInput,
    ): Promise<ConfirmLiveSessionPaymentResult> {
        const result = await this._confirmationTransaction.execute(input);

        // A successful booking does not require a refund.
        if (result.outcome === "confirmed") {
            return result;
        }

        // Do not contact the gateway again for a terminal refund.
        if (
            result.outcome === "refunded" ||
            result.refundStatus === RefundStatus.FAILED
        ) {
            return result;
        }

        // The confirmation transaction has already committed.
        // External refund processing happens outside it.
        const refund = await this._refundProcessingService.process(result.refundId);

        return {
            ...result,
            outcome:
                refund.status === RefundStatus.PROCESSED
                    ? "refunded"
                    : "refund_pending",
            refundStatus: refund.status,
        };
    }
}