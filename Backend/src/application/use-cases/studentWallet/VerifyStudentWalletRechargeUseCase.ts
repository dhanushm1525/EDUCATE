import {
    VerifyStudentWalletRechargeInput,
    StudentWalletRechargeVerificationResponseDTO,
} from "../../dtos/studentWallet/StudentWalletRechargeVerificationDTO";

import { IVerifyStudentWalletRechargeUseCase } from "../../interfaces/studentWallet/IVerifyStudentWalletRechargeUseCase";

import { IPaymentVerificationGateway } from "../../interfaces/services/IPaymentVerificationGateway";

import { IPaymentReconciliationGateway } from "../../interfaces/services/IPaymentReconciliationGateway";

import {
    IStudentWalletRechargeCreditTransaction,
    StudentWalletRechargeCreditPayment,
} from "../../interfaces/services/IStudentWalletRechargeCreditTransaction";

import { IStudentWalletRechargeRepository } from "../../../domain/repositories/studentWalletRepositories/IStudentWalletRechargeRepository";

import { StudentWalletRechargePolicy } from "../../../domain/policies/StudentWalletRechargePolicy";

import { StudentWalletResponseMapper } from "../../mappers/StudentWalletResponseMapper";

import { StudentWalletRechargeStatus } from "../../../shared/enums/StudentWalletRechargeStatus";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

import { AppError } from "../../../shared/errors/AppError";

export class VerifyStudentWalletRechargeUseCase
    implements IVerifyStudentWalletRechargeUseCase {
    constructor(
        private readonly _rechargeRepository: IStudentWalletRechargeRepository,

        private readonly _paymentGateway: IPaymentVerificationGateway &
            IPaymentReconciliationGateway,

        private readonly _rechargeCreditTransaction: IStudentWalletRechargeCreditTransaction,
    ) { }

    async execute(
        input: VerifyStudentWalletRechargeInput,
    ): Promise<StudentWalletRechargeVerificationResponseDTO> {
        // ============================================
        // VALIDATE VERIFICATION INPUT
        // ============================================

        this.validateInput(input);

        // ============================================
        // FIND RECHARGE REQUEST
        // ============================================

        const recharge =
            await this._rechargeRepository.findById(
                input.rechargeId,
            );

        if (
            !recharge ||
            recharge.userId !== input.userId.toLowerCase()
        ) {
            throw new AppError(
                "Wallet recharge not found",
                HttpStatusCode.NOT_FOUND,
            );
        }

        if (!recharge.rechargeId) {
            throw new Error(
                "Student wallet recharge ID is missing",
            );
        }

        const rechargeId = recharge.rechargeId;

        // ============================================
        // VALIDATE RECHARGE STATE
        // ============================================

        StudentWalletRechargePolicy.validatePaymentState(
            recharge,
        );

        if (
            !recharge.razorpayOrderId ||
            recharge.razorpayOrderId !== input.razorpayOrderId
        ) {
            throw new AppError(
                "Invalid recharge order ID",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        // ============================================
        // VERIFY RAZORPAY PAYMENT SIGNATURE
        // ============================================

        const isSignatureValid =
            this._paymentGateway.verifyPaymentSignature(
                recharge.razorpayOrderId,

                input.razorpayPaymentId,

                input.razorpaySignature,
            );

        if (!isSignatureValid) {
            throw new AppError(
                "Invalid payment signature",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        // ============================================
        // VALIDATE EXISTING PAYMENT REFERENCE
        // ============================================

        if (
            recharge.razorpayPaymentId &&
            recharge.razorpayPaymentId !==
            input.razorpayPaymentId
        ) {
            throw new AppError(
                "Recharge is associated with another payment",
                HttpStatusCode.CONFLICT,
            );
        }

        // ============================================
        // FETCH ORDER FROM RAZORPAY
        // ============================================

        const order =
            await this._paymentGateway.fetchOrder(
                recharge.razorpayOrderId,
            );

        StudentWalletRechargePolicy.validateOrder(
            recharge,

            order,
        );

        // ============================================
        // VALIDATE ORDER PAYMENT STATUS
        // ============================================

        if (
            order.status !== "paid" ||
            order.amountPaid !== recharge.amount ||
            order.amountDue !== 0
        ) {
            throw new AppError(
                "Recharge order has not been fully paid",
                HttpStatusCode.CONFLICT,
            );
        }

        // ============================================
        // FETCH ORDER PAYMENTS FROM RAZORPAY
        // ============================================

        const payments =
            await this._paymentGateway.fetchOrderPayments(
                recharge.razorpayOrderId,
            );

        const payment = payments.find(
            (item) =>
                item.id === input.razorpayPaymentId,
        );

        if (!payment) {
            throw new AppError(
                "Payment does not belong to this recharge order",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        // ============================================
        // VALIDATE CAPTURED PAYMENT
        // ============================================

        if (
            !payment.captured ||
            payment.status !== "captured"
        ) {
            throw new AppError(
                "Recharge payment has not been captured",
                HttpStatusCode.CONFLICT,
            );
        }

        // ============================================
        // VALIDATE CAPTURED PAYMENT COUNT
        // ============================================

        const capturedPayments = payments.filter(
            (item) =>
                item.captured ||
                item.status === "captured",
        );

        if (capturedPayments.length !== 1) {
            throw new AppError(
                "Recharge payment requires reconciliation",
                HttpStatusCode.CONFLICT,
            );
        }

        // ============================================
        // PREVENT CREDITING REFUNDED PAYMENTS
        // ============================================

        if (
            payment.amountRefunded !== 0 ||
            payment.refundStatus !== null
        ) {
            throw new AppError(
                "Refunded or unresolved payments cannot be credited",
                HttpStatusCode.CONFLICT,
            );
        }

        // ============================================
        // PREPARE VERIFIED PAYMENT EVIDENCE
        // ============================================

        const verifiedPayment: StudentWalletRechargeCreditPayment =
        {
            id: payment.id,

            orderId: payment.order_id,

            amount: payment.amount,

            currency: payment.currency,

            status: payment.status,
        };

        // ============================================
        // VALIDATE AMOUNT, CURRENCY AND ORDER
        // ============================================

        StudentWalletRechargePolicy.validatePayment(
            recharge,

            verifiedPayment,
        );

        // ============================================
        // EXECUTE ATOMIC RECHARGE CREDIT
        // ============================================

        try {
            const result =
                await this._rechargeCreditTransaction.execute({
                    rechargeId,

                    userId: recharge.userId,

                    payment: verifiedPayment,
                });

            // ============================================
            // VALIDATE COMPLETED RECHARGE RESULT
            // ============================================

            if (
                !result.recharge.rechargeId ||
                !result.recharge.creditedAt ||
                !result.recharge.razorpayPaymentId ||
                result.recharge.status !==
                StudentWalletRechargeStatus.CREDITED
            ) {
                throw new Error(
                    "Invalid completed recharge response",
                );
            }

            // ============================================
            // RETURN UPDATED WALLET AND TRANSACTION
            // ============================================

            return {
                rechargeId: result.recharge.rechargeId,

                status: StudentWalletRechargeStatus.CREDITED,

                amount: result.recharge.amount,

                currency: result.recharge.currency,

                razorpayPaymentId:
                    result.recharge.razorpayPaymentId,

                wallet:
                    StudentWalletResponseMapper.toWalletDTO(
                        result.wallet,
                    ),

                transaction:
                    StudentWalletResponseMapper.toTransactionDTO(
                        result.transaction,
                    ),

                alreadyCredited: result.alreadyCredited,

                creditedAt:
                    result.recharge.creditedAt.toISOString(),
            };
        } catch (error: unknown) {
            // ============================================
            // HANDLE CAPTURED BUT NOT CREDITED PAYMENT
            // ============================================

            try {
                await this._rechargeRepository.markReconciliationRequired(
                    rechargeId,

                    "Captured recharge payment requires credit reconciliation",
                );
            } catch {
                // Preserve the original transaction error.
                // The persisted recharge can be checked again
                // by a subsequent verification or recovery.
            }

            throw error;
        }
    }

    // ============================================
    // VALIDATE VERIFICATION INPUT
    // ============================================

    private validateInput(
        input: VerifyStudentWalletRechargeInput,
    ): void {
        const objectIdPattern = /^[a-f\d]{24}$/i;

        if (
            typeof input.userId !== "string" ||
            !objectIdPattern.test(input.userId) ||
            typeof input.rechargeId !== "string" ||
            !objectIdPattern.test(input.rechargeId)
        ) {
            throw new AppError(
                "Invalid recharge or user ID",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        if (
            typeof input.razorpayOrderId !== "string" ||
            input.razorpayOrderId.length > 200 ||
            !/^order_[a-zA-Z0-9]+$/.test(
                input.razorpayOrderId,
            )
        ) {
            throw new AppError(
                "Invalid Razorpay order ID",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        if (
            typeof input.razorpayPaymentId !== "string" ||
            input.razorpayPaymentId.length > 200 ||
            !/^pay_[a-zA-Z0-9]+$/.test(
                input.razorpayPaymentId,
            )
        ) {
            throw new AppError(
                "Invalid Razorpay payment ID",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        if (
            typeof input.razorpaySignature !== "string" ||
            !/^[a-f\d]{64}$/i.test(
                input.razorpaySignature,
            )
        ) {
            throw new AppError(
                "Invalid Razorpay payment signature",
                HttpStatusCode.BAD_REQUEST,
            );
        }
    }
}