import { LiveSessionCheckoutIntent } from "../../../domain/entities/LiveSessionCheckoutIntent";

export interface ClaimLiveSessionCheckoutInput {
    bookingId: string;

    userId: string;

    reservationAttemptId: string;
}

export interface ClaimLiveSessionCheckoutResult {
    checkoutIntent: LiveSessionCheckoutIntent;

    alreadyClaimed: boolean;
}

export interface ILiveSessionCheckoutClaimTransaction {

    execute(
        input: ClaimLiveSessionCheckoutInput,
    ): Promise<ClaimLiveSessionCheckoutResult>;
}