import { PayoutStatus } from "../../../shared/enums/PayoutStatus";

import {
    FinancePaginationDTO,
    FinancePaginationInput,
} from "./FinancePaginationDTO";

export interface PayoutRequestsInput
    extends FinancePaginationInput {

    status?: PayoutStatus;
}

export interface AdminPayoutRequestsInput
    extends PayoutRequestsInput {

    teacherId?: string;
}

export interface PayoutRequestResponseDTO {
    payoutId: string;

    teacherId: string;
    walletId: string;

    amount: number;

    currency: "INR";

    status: PayoutStatus;

    settlementReference?: string;
    rejectionReason?: string;

    reviewedBy?: string;
    reviewedAt?: string;

    settledBy?: string;
    settledAt?: string;

    createdAt: string;
    updatedAt: string;
}

export interface PayoutRequestsResponseDTO {
    payouts: PayoutRequestResponseDTO[];

    pagination: FinancePaginationDTO;
}