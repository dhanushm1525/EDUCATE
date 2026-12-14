import { RefundStatus } from "../../../shared/enums/RefundStatus";

export interface ConfirmLiveSessionPaymentInput {
  paymentRecordId: string;

  userId: string;

  razorpayOrderId: string;

  razorpayPaymentId: string;

  amount: number;

  currency: "INR";
}

export interface ConfirmedLiveSessionPaymentResult {
  outcome: "confirmed";

  paymentId: string;

  bookingId: string;

  liveSessionId: string;

  alreadyProcessed: boolean;
}

export interface RefundRequiredLiveSessionPaymentResult {
  outcome: "refund_pending" | "refunded";

  paymentId: string;

  bookingId: string;

  liveSessionId: string;

  refundId: string;

  refundStatus: RefundStatus;

  alreadyProcessed: boolean;
}

export type ConfirmLiveSessionPaymentResult =
  | ConfirmedLiveSessionPaymentResult
  | RefundRequiredLiveSessionPaymentResult;

export interface ILiveSessionPaymentConfirmationTransaction {
  execute(
    input: ConfirmLiveSessionPaymentInput,
  ): Promise<ConfirmLiveSessionPaymentResult>;
}