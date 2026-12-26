import {
    CreateStudentWalletRechargeOrderInput,
    StudentWalletRechargeOrderResponseDTO,
} from "../../dtos/studentWallet/StudentWalletRechargeOrderDTO";

import { ICreateStudentWalletRechargeOrderUseCase } from "../../interfaces/studentWallet/ICreateStudentWalletRechargeOrderUseCase";

import { IPaymentOrderGateway } from "../../interfaces/services/IPaymentOrderGateway";

import { IStudentWalletRechargeRepository } from "../../../domain/repositories/studentWalletRepositories/IStudentWalletRechargeRepository";

import { StudentWalletRecharge } from "../../../domain/entities/StudentWalletRecharge";

import { StudentWalletRechargePolicy } from "../../../domain/policies/StudentWalletRechargePolicy";

import { StudentWalletRechargeStatus } from "../../../shared/enums/StudentWalletRechargeStatus";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

import { AppError } from "../../../shared/errors/AppError";

export class CreateStudentWalletRechargeOrderUseCase
    implements ICreateStudentWalletRechargeOrderUseCase {
    constructor(
        private readonly _rechargeRepository: IStudentWalletRechargeRepository,

        private readonly _paymentOrderGateway: IPaymentOrderGateway,

        private readonly _razorpayKeyId: string,
    ) { }

    async execute(
        input: CreateStudentWalletRechargeOrderInput,
    ): Promise<StudentWalletRechargeOrderResponseDTO> {
        // ============================================
        // VALIDATE RECHARGE REQUEST
        // ============================================

        StudentWalletRechargePolicy.validateAmount(
            input.amount,
        );

        StudentWalletRechargePolicy.validateRequestId(
            input.requestId,
        );

        if (!this._razorpayKeyId.trim()) {
            throw new AppError(
                "Payment gateway is not configured",
                HttpStatusCode.INTERNAL_SERVER_ERROR,
            );
        }

        // ============================================
        // CREATE OR REUSE RECHARGE REQUEST
        // ============================================

        const recharge =
            await this._rechargeRepository.createOrGet({
                userId: input.userId,

                amount: input.amount,

                requestId: input.requestId,

                currency: "INR",
            });

        if (!recharge.rechargeId) {
            throw new Error(
                "Student wallet recharge ID is missing",
            );
        }

        const rechargeId = recharge.rechargeId;

        // ============================================
        // HANDLE ALREADY COMPLETED REQUESTS
        // ============================================

        const existingResponse =
            this.getExistingResponse(recharge);

        if (existingResponse) {
            return existingResponse;
        }

        // ============================================
        // VALIDATE RECHARGE STATUS
        // ============================================

        if (
            recharge.status ===
            StudentWalletRechargeStatus.FAILED
        ) {
            throw new AppError(
                "This recharge has failed. Please create a new recharge request.",
                HttpStatusCode.CONFLICT,
            );
        }

        if (
            recharge.status ===
            StudentWalletRechargeStatus.RECONCILIATION_REQUIRED
        ) {
            throw this.createPendingRechargeError();
        }

        if (
            recharge.status !==
            StudentWalletRechargeStatus.INITIATED
        ) {
            throw new Error(
                "Unexpected student wallet recharge status",
            );
        }

        // ============================================
        // ATOMICALLY CLAIM GATEWAY REQUEST
        // ============================================

        const claimedRecharge =
            await this._rechargeRepository.claimGatewayRequest(
                rechargeId,

                new Date(),
            );

        if (!claimedRecharge) {
            // Another request may already be creating
            // or recording the Razorpay order.

            const latestRecharge =
                await this._rechargeRepository.findById(
                    rechargeId,
                );

            if (latestRecharge) {
                const latestResponse =
                    this.getExistingResponse(latestRecharge);

                if (latestResponse) {
                    return latestResponse;
                }
            }

            throw this.createPendingRechargeError();
        }

        // ============================================
        // CREATE RAZORPAY ORDER
        // ============================================

        try {
            const order =
                await this._paymentOrderGateway.createOrder(
                    claimedRecharge.amount,

                    claimedRecharge.currency,

                    claimedRecharge.receipt,
                );

            // ============================================
            // VALIDATE GATEWAY ORDER
            // ============================================

            StudentWalletRechargePolicy.validateOrder(
                claimedRecharge,

                order,
            );

            // ============================================
            // RECORD SUCCESSFUL ORDER CREATION
            // ============================================

            const updatedRecharge =
                await this._rechargeRepository.markOrderCreated(
                    rechargeId,

                    order.id,

                    new Date(),
                );

            if (!updatedRecharge) {
                throw new Error(
                    "Failed to persist student wallet recharge order",
                );
            }

            // ============================================
            // RETURN CHECKOUT RESPONSE
            // ============================================

            const response =
                this.getExistingResponse(updatedRecharge);

            if (!response) {
                throw new Error(
                    "Invalid recharge state after order creation",
                );
            }

            return response;
        } catch {
            // ============================================
            // HANDLE UNCERTAIN GATEWAY OUTCOME
            // ============================================

            // A gateway error does not guarantee that
            // Razorpay failed to create the order.
            //
            // Never automatically create a second order
            // for the same recharge request.

            try {
                const latestRecharge =
                    await this._rechargeRepository.findById(
                        rechargeId,
                    );

                if (latestRecharge) {
                    const latestResponse =
                        this.getExistingResponse(latestRecharge);

                    if (latestResponse) {
                        return latestResponse;
                    }

                    await this._rechargeRepository.markReconciliationRequired(
                        rechargeId,

                        "Recharge order creation or persistence requires reconciliation",
                    );
                }
            } catch {
                // If the database is temporarily unavailable,
                // the persisted gateway request timestamp
                // remains available for background recovery.
            }

            throw this.createPendingRechargeError();
        }
    }

    // ============================================
    // BUILD EXISTING RECHARGE RESPONSE
    // ============================================

    private getExistingResponse(
        recharge: StudentWalletRecharge,
    ): StudentWalletRechargeOrderResponseDTO | null {
        if (!recharge.rechargeId) {
            throw new Error(
                "Student wallet recharge ID is missing",
            );
        }

        // ============================================
        // ALREADY CREDITED RESPONSE
        // ============================================

        if (
            recharge.status ===
            StudentWalletRechargeStatus.CREDITED
        ) {
            if (
                !recharge.walletTransactionId ||
                !recharge.creditedAt ||
                !recharge.razorpayOrderId ||
                !recharge.razorpayPaymentId
            ) {
                throw new Error(
                    "Credited recharge has missing financial references",
                );
            }

            return {
                rechargeId: recharge.rechargeId,

                requestId: recharge.requestId,

                status: StudentWalletRechargeStatus.CREDITED,

                walletTransactionId:
                    recharge.walletTransactionId,

                amount: recharge.amount,

                currency: recharge.currency,

                creditedAt:
                    recharge.creditedAt.toISOString(),
            };
        }

        // ============================================
        // EXISTING CHECKOUT RESPONSE
        // ============================================

        if (
            recharge.status ===
            StudentWalletRechargeStatus.ORDER_CREATED
        ) {
            if (
                !recharge.razorpayOrderId ||
                !recharge.orderCreatedAt
            ) {
                throw new Error(
                    "Recharge order details are missing",
                );
            }

            return {
                rechargeId: recharge.rechargeId,

                requestId: recharge.requestId,

                status:
                    StudentWalletRechargeStatus.ORDER_CREATED,

                razorpayOrderId: recharge.razorpayOrderId,

                razorpayKeyId: this._razorpayKeyId,

                amount: recharge.amount,

                currency: recharge.currency,
            };
        }

        return null;
    }

    // ============================================
    // CREATE PENDING RECHARGE ERROR
    // ============================================

    private createPendingRechargeError(): AppError {
        return new AppError(
            "Your recharge request is being processed. Please retry using the same request ID.",
            HttpStatusCode.CONFLICT,
        );
    }
}