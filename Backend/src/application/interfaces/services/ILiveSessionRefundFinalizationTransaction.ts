import { GatewayRefund } from "./IPaymentRefundGateway";

import { RefundDestination } from "../../../shared/enums/RefundDestination";

// ============================================
// RAZORPAY REFUND FINALIZATION INPUT
// ============================================

export interface FinalizeRazorpayLiveSessionRefundInput {
  refundId: string;

  destination?: RefundDestination.RAZORPAY;

  gatewayRefund: GatewayRefund;
}

// ============================================
// WALLET REFUND FINALIZATION INPUT
// ============================================

export interface FinalizeWalletLiveSessionRefundInput {
  refundId: string;

  destination: RefundDestination.STUDENT_WALLET;

  gatewayRefund?: never;
}

// ============================================
// REFUND FINALIZATION INPUT
// ============================================

export type FinalizeLiveSessionRefundInput =
  | FinalizeRazorpayLiveSessionRefundInput
  | FinalizeWalletLiveSessionRefundInput;

// ============================================
// REFUND FINALIZATION RESULT
// ============================================

export interface FinalizeLiveSessionRefundResult {
  refundId: string;

  paymentId: string;

  bookingId: string;

  bookingUpdated: boolean;

  alreadyProcessed: boolean;

  walletTransactionId?: string;
}

// ============================================
// REFUND FINALIZATION TRANSACTION CONTRACT
// ============================================

export interface ILiveSessionRefundFinalizationTransaction {
  execute(
    input: FinalizeLiveSessionRefundInput,
  ): Promise<FinalizeLiveSessionRefundResult>;
}