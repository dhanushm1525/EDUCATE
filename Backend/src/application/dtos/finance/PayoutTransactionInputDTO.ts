// ============================================
// TEACHER PAYOUT REQUEST
// ============================================

export interface CreatePayoutRequestInput {

    amount: number;

    requestId: string;
}

export interface ReservePayoutTransactionInput
    extends CreatePayoutRequestInput {

    teacherId: string;
}

// ============================================
// ADMIN PAYOUT APPROVAL
// ============================================

export interface ApprovePayoutTransactionInput {

    payoutId: string;

    adminId: string;
}

// ============================================
// ADMIN PAYOUT REJECTION
// ============================================

export interface RejectPayoutInput {

    rejectionReason: string;
}

export interface RejectPayoutTransactionInput
    extends RejectPayoutInput {

    payoutId: string;

    adminId: string;
}

// ============================================
// ADMIN PAYOUT SETTLEMENT
// ============================================

export interface SettlePayoutInput {

    settlementReference: string;
}

export interface SettlePayoutTransactionInput
    extends SettlePayoutInput {

    payoutId: string;

    adminId: string;
}