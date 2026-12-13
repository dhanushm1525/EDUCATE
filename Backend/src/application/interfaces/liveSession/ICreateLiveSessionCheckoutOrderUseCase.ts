import { LiveSessionCheckoutOrderDTO } from "../../dtos/liveSessions/LiveSessionCheckoutOrderDTO";

export interface CreateLiveSessionCheckoutInput {

    bookingId: string;

    userId: string;

    reservationAttemptId: string;
}

export interface ICreateLiveSessionCheckoutOrderUseCase {

    execute(
        input: CreateLiveSessionCheckoutInput,
    ): Promise<LiveSessionCheckoutOrderDTO>;
}