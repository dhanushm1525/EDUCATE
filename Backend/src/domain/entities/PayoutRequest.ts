import { PayoutStatus } from "../../shared/enums/PayoutStatus";

export interface PayoutRequest {
    payoutId?: string;

    teacherId: string;
    walletId: string;

    amount: number;
    currency: "INR";

    status: PayoutStatus;

    // Manual settlement information.
    settlementReference?: string;

    rejectionReason?: string;

    reviewedBy?: string;
    reviewedAt?: Date;

    settledBy?: string;
    settledAt?: Date;

    createdAt: Date;
    updatedAt: Date;
}