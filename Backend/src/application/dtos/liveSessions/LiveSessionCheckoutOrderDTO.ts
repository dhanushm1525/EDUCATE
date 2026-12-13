export interface LiveSessionCheckoutOrderDTO {

    checkoutIntentId: string;

    bookingId: string;

    liveSessionId: string;

    reservationAttemptId: string;

    paymentId: string;

    razorpayOrderId: string;

    razorpayKeyId: string;

    amount: number;

    currency: "INR";

    reservationExpiresAt: string;

    alreadyCreated: boolean;
}