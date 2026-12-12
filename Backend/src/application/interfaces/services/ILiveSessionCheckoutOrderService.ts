export interface CreateLiveSessionCheckoutOrderInput {

    bookingId: string;

    userId: string;

    reservationAttemptId: string;
}

export interface CreateLiveSessionCheckoutOrderResult {

    checkoutIntentId: string;

    bookingId: string;

    liveSessionId: string;

    reservationAttemptId: string;

    paymentId: string;

    razorpayOrderId: string;

    amount: number;

    currency: "INR";

    reservationExpiresAt: Date;

    alreadyCreated: boolean;
}

export interface ILiveSessionCheckoutOrderService {

    execute(
        input: CreateLiveSessionCheckoutOrderInput,
    ): Promise<CreateLiveSessionCheckoutOrderResult>;
}