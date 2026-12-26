import { RefundStatus } from "../../../shared/enums/RefundStatus";

import { RefundDestination } from "../../../shared/enums/RefundDestination";

import { GatewayRefund } from "./IPaymentRefundGateway";

// ============================================
// TERMINAL REFUND RESULT
// ============================================

export interface TerminalLiveSessionRefundResult {
  status:
  | RefundStatus.PROCESSED
  | RefundStatus.FAILED;
}

// ============================================
// RAZORPAY REFUND PREPARATION RESULT
// ============================================

export interface PreparedRazorpayLiveSessionRefund {
  status: RefundStatus.PROCESSING;

  destination?: RefundDestination.RAZORPAY;

  refundId: string;

  razorpayPaymentId: string;

  razorpayRefundId?: string;

  amount: number;
}

// ============================================
// WALLET REFUND PREPARATION RESULT
// ============================================

export interface PreparedWalletLiveSessionRefund {
  status: RefundStatus.PROCESSING;

  destination: RefundDestination.STUDENT_WALLET;

  refundId: string;

  amount: number;
}

// ============================================
// REFUND PREPARATION RESULT
// ============================================

export type PrepareLiveSessionRefundResult =
  | TerminalLiveSessionRefundResult
  | PreparedRazorpayLiveSessionRefund
  | PreparedWalletLiveSessionRefund;

// ============================================
// REFUND PROCESSING TRANSACTION CONTRACT
// ============================================

export interface ILiveSessionRefundProcessingTransaction {
  prepare(
    refundId: string,
  ): Promise<PrepareLiveSessionRefundResult>;

  recordGatewayResult(
    refundId: string,

    gatewayRefund: GatewayRefund,
  ): Promise<RefundStatus>;
}