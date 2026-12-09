import { AppError } from "../../shared/errors/AppError";
import { HttpStatusCode } from "../../shared/enums/HttpStatusCode";

export class PaymentAmountPolicy {
    private static readonly MINIMUM_PAYABLE_AMOUNT = 100;

    static validatePayableAmount(amount: number): void {
        if (
            !Number.isSafeInteger(amount) ||
            amount < this.MINIMUM_PAYABLE_AMOUNT
        ) {
            throw new AppError(
                "The minimum payable amount is ₹1",
                HttpStatusCode.BAD_REQUEST,
            );
        }
    }

    static validatePricing(
        originalAmount: number,
        discountAmount: number,
        finalAmount: number,
    ): void {
        if (
            !Number.isSafeInteger(originalAmount) ||
            originalAmount <= 0 ||
            !Number.isSafeInteger(discountAmount) ||
            discountAmount < 0 ||
            discountAmount > originalAmount ||
            finalAmount !== originalAmount - discountAmount
        ) {
            throw new AppError(
                "Invalid payment pricing",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        this.validatePayableAmount(finalAmount);
    }
}