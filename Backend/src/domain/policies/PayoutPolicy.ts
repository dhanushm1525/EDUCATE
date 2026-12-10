import { PayoutStatus } from "../../shared/enums/PayoutStatus";

import { AppError } from "../../shared/errors/AppError";

import { HttpStatusCode } from "../../shared/enums/HttpStatusCode";

export class PayoutPolicy {

    static readonly MINIMUM_AMOUNT = 1;

    // ============================================
    // VALIDATE PAYOUT AMOUNT
    // ============================================

    static validateAmount(
        amount: number,
    ): void {

        if (
            !Number.isSafeInteger(amount) ||

            amount < this.MINIMUM_AMOUNT
        ) {
            throw new AppError(
                "Withdrawal amount must be a positive integer in paise",
                HttpStatusCode.BAD_REQUEST,
            );
        }
    }

    // ============================================
    // VALIDATE AVAILABLE BALANCE
    // ============================================

    static validateAvailableBalance(
        amount: number,
        availableBalance: number,
    ): void {

        this.validateAmount(amount);

        if (
            !Number.isSafeInteger(availableBalance) ||
            availableBalance < 0
        ) {
            throw new Error(
                "Invalid available wallet balance",
            );
        }

        if (amount > availableBalance) {
            throw new AppError(
                "Insufficient available wallet balance",
                HttpStatusCode.BAD_REQUEST,
            );
        }
    }

    // ============================================
    // VALIDATE REQUEST ID
    // ============================================

    static validateRequestId(
        requestId: string,
    ): void {

        const uuidV4Pattern =
            /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

        if (
            typeof requestId !== "string" ||

            !uuidV4Pattern.test(requestId)
        ) {
            throw new AppError(
                "Invalid payout request ID",
                HttpStatusCode.BAD_REQUEST,
            );
        }
    }

    // ============================================
    // VALIDATE APPROVAL
    // ============================================

    static validateApproval(
        status: PayoutStatus,
    ): void {

        if (status !== PayoutStatus.PENDING) {
            throw new AppError(
                "Only pending payout requests can be approved",
                HttpStatusCode.CONFLICT,
            );
        }
    }

    // ============================================
    // VALIDATE REJECTION
    // ============================================

    static validateRejection(
        status: PayoutStatus,
    ): void {

        if (status !== PayoutStatus.PENDING) {
            throw new AppError(
                "Only pending payout requests can be rejected",
                HttpStatusCode.CONFLICT,
            );
        }
    }

    // ============================================
    // VALIDATE SETTLEMENT
    // ============================================

    static validateSettlement(
        status: PayoutStatus,
    ): void {

        if (status !== PayoutStatus.APPROVED) {
            throw new AppError(
                "Only approved payout requests can be settled",
                HttpStatusCode.CONFLICT,
            );
        }
    }

    // ============================================
    // VALIDATE REJECTION REASON
    // ============================================

    static validateRejectionReason(
        reason: string,
    ): string {

        if (typeof reason !== "string") {
            throw new AppError(
                "Rejection reason is required",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        const normalizedReason = reason.trim();

        if (
            normalizedReason.length === 0 ||

            normalizedReason.length > 500
        ) {
            throw new AppError(
                "Rejection reason must contain between 1 and 500 characters",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        return normalizedReason;
    }

    // ============================================
    // VALIDATE SETTLEMENT REFERENCE
    // ============================================

    static validateSettlementReference(
        reference: string,
    ): string {

        if (typeof reference !== "string") {
            throw new AppError(
                "Settlement reference is required",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        const normalizedReference =
            reference.trim().toUpperCase();

        if (
            normalizedReference.length === 0 ||

            normalizedReference.length > 200
        ) {
            throw new AppError(
                "Settlement reference must contain between 1 and 200 characters",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        return normalizedReference;
    }
}