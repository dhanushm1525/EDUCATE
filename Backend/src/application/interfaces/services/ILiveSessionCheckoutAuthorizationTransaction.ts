import { LiveSessionCheckoutIntent } from "../../../domain/entities/LiveSessionCheckoutIntent";

export interface AuthorizeLiveSessionCheckoutInput {
    checkoutIntentId: string;
    userId: string;
}

export interface AuthorizeLiveSessionCheckoutResult {
    checkoutIntent: LiveSessionCheckoutIntent;
    authorized: boolean;
}

export interface ILiveSessionCheckoutAuthorizationTransaction {
    execute(
        input: AuthorizeLiveSessionCheckoutInput,
    ): Promise<AuthorizeLiveSessionCheckoutResult>;
}