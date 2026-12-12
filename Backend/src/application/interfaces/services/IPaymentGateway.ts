import type {
    IPaymentOrderGateway,
} from "./IPaymentOrderGateway";

import type {
    IPaymentVerificationGateway,
} from "./IPaymentVerificationGateway";

import type {
    IPaymentWebhookVerifier,
} from "./IPaymentWebhookVerifier";

import type {
    IPaymentReconciliationGateway,
} from "./IPaymentReconciliationGateway";

export interface RazorpayOrder {

    id: string;

    amount: number;

    currency: string;

    receipt: string;
}

export interface RazorpayPayment {

    id: string;

    order_id: string;

    amount: number;

    currency: string;

    status: string;
}

export interface IPaymentGateway
    extends IPaymentOrderGateway,
        IPaymentVerificationGateway,
        IPaymentWebhookVerifier,
        IPaymentReconciliationGateway {}