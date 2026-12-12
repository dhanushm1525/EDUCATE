import { LiveSessionBookingStatus } from "../../shared/enums/LiveSessionBookingStatus";

export interface LiveSessionBooking {
    bookingId?: string;

    liveSessionId: string;
    userId: string;

    // Identifies the current reservation attempt.
    reservationAttemptId: string;

    // Identifies the checkout associated with the current attempt.
    checkoutIntentId?: string;

    // Associated payment after booking confirmation.
    paymentId?: string;

    // Pricing snapshot in paise.
    amount: number;
    currency: "INR";

    status: LiveSessionBookingStatus;

    reservationExpiresAt?: Date;

    bookedAt?: Date;

    cancelledAt?: Date;
    cancellationReason?: string;
    cancelledBy?: string;

    refundedAt?: Date;

    createdAt: Date;
    updatedAt: Date;
}