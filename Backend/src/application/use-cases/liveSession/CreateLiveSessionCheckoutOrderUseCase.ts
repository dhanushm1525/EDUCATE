import {
    CreateLiveSessionCheckoutInput,
    ICreateLiveSessionCheckoutOrderUseCase,
} from "../../interfaces/liveSession/ICreateLiveSessionCheckoutOrderUseCase";

import { ILiveSessionCheckoutOrderService } from "../../interfaces/services/ILiveSessionCheckoutOrderService";

import { LiveSessionCheckoutOrderDTO } from "../../dtos/liveSessions/LiveSessionCheckoutOrderDTO";

export class CreateLiveSessionCheckoutOrderUseCase
    implements ICreateLiveSessionCheckoutOrderUseCase {

    constructor(

        private readonly _checkoutOrderService:
            ILiveSessionCheckoutOrderService,

        private readonly _razorpayKeyId: string,

    ) {}

    async execute(
        input: CreateLiveSessionCheckoutInput,
    ): Promise<LiveSessionCheckoutOrderDTO> {

        const result =
            await this._checkoutOrderService.execute(
                input,
            );

        return {

            ...result,

            razorpayKeyId:
                this._razorpayKeyId,

            reservationExpiresAt:
                result.reservationExpiresAt.toISOString(),
        };
    }
}