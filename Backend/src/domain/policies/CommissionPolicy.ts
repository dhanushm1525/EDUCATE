export interface CommissionResult {
    grossAmount: number;

    commissionPercentage: number;
    commissionAmount: number;

    teacherAmount: number;

    currency: "INR";
}

export class CommissionPolicy {
    static readonly COMMISSION_PERCENTAGE = 20;

    static calculate(
        grossAmount: number,
    ): CommissionResult {

        if (
            !Number.isSafeInteger(grossAmount) ||
            grossAmount <= 0
        ) {
            throw new Error(
                "Gross amount must be a positive integer in paise",
            );
        }

        // Fixed 20% commission.
        const commissionAmount = Math.floor(grossAmount / 5,);

        const teacherAmount = grossAmount - commissionAmount;

        return {
            grossAmount,

            commissionPercentage: this.COMMISSION_PERCENTAGE,

            commissionAmount,

            teacherAmount,

            currency: "INR",
        };
    }
}