import { StudentWalletRechargeStatus } from "../../../shared/enums/StudentWalletRechargeStatus";

import {
    StudentWalletResponseDTO,
    StudentWalletTransactionResponseDTO,
} from "./StudentWalletResponseDTO";

// ============================================
// VERIFY RECHARGE PAYMENT INPUT
// ============================================

export interface VerifyStudentWalletRechargeInput {
    userId: string;

    rechargeId: string;

    razorpayOrderId: string;

    razorpayPaymentId: string;

    razorpaySignature: string;
}

// ============================================
// VERIFY RECHARGE PAYMENT RESPONSE
// ============================================

export interface StudentWalletRechargeVerificationResponseDTO {
    rechargeId: string;

    status: StudentWalletRechargeStatus.CREDITED;

    amount: number;

    currency: "INR";

    razorpayPaymentId: string;

    wallet: StudentWalletResponseDTO;

    transaction: StudentWalletTransactionResponseDTO;

    alreadyCredited: boolean;

    creditedAt: string;
}