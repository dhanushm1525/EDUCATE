import { LiveSessionCheckoutIntent } from "../../entities/LiveSessionCheckoutIntent";

export interface ILiveSessionCheckoutIntentRepository {
    findById(
        checkoutIntentId: string,
    ): Promise<LiveSessionCheckoutIntent | null>;

    findByReservationAttemptId(
        reservationAttemptId: string,
    ): Promise<LiveSessionCheckoutIntent | null>;

    findByReceipt(
        receipt: string,
    ): Promise<LiveSessionCheckoutIntent | null>;

    findByRazorpayOrderId(
        razorpayOrderId: string,
    ): Promise<LiveSessionCheckoutIntent | null>;

    findByPaymentId(
        paymentId: string,
    ): Promise<LiveSessionCheckoutIntent | null>;

    findByBookingId(
        bookingId: string,
    ): Promise<LiveSessionCheckoutIntent[]>;

    findReconciliationCandidates(
        updatedBefore: Date,
        limit: number,
    ): Promise<LiveSessionCheckoutIntent[]>;

    findExpiredClaims(
        expiredBefore: Date,
        limit: number,
    ): Promise<LiveSessionCheckoutIntent[]>;

    findStaleGatewayRequests(
        startedBefore: Date,
        limit: number,
    ): Promise<LiveSessionCheckoutIntent[]>;
}