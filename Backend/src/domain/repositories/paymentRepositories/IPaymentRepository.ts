import {
    Payment,
    PaymentStatus,
} from "../../entities/Payment";

export interface IPaymentRepository {

    create(
        payment: Payment,
    ): Promise<Payment>;

    findById(
        paymentId: string,
    ): Promise<Payment | null>;

    findByRazorpayOrderId(
        orderId: string,
    ): Promise<Payment | null>;

    findByRazorpayPaymentId(
        paymentId: string,
    ): Promise<Payment | null>;

    findByReservationAttemptId(
        reservationAttemptId: string,
    ): Promise<Payment | null>;

    findByUserId(
        userId: string,
    ): Promise<Payment[]>;

    update(
        paymentId: string,
        payment: Partial<Payment>,
    ): Promise<Payment | null>;

    updateIfStatusMatches(
        paymentId: string,
        expectedStatus: PaymentStatus,
        payment: Partial<Payment>,
    ): Promise<Payment | null>;
}