import { LiveSessionCheckoutIntent } from "../../../domain/entities/LiveSessionCheckoutIntent";

import { LiveSessionPayment } from "../../../domain/entities/Payment";

import type { RazorpayOrder } from "./IPaymentGateway";

export interface PersistLiveSessionCheckoutOrderInput {

    checkoutIntentId: string;

    userId: string;

    razorpayOrder: RazorpayOrder;
}

export interface PersistLiveSessionCheckoutOrderResult {

    checkoutIntent: LiveSessionCheckoutIntent;

    payment: LiveSessionPayment;

    alreadyPersisted: boolean;
}

export interface ILiveSessionCheckoutOrderTransaction {

    execute(
        input: PersistLiveSessionCheckoutOrderInput,
    ): Promise<PersistLiveSessionCheckoutOrderResult>;
}