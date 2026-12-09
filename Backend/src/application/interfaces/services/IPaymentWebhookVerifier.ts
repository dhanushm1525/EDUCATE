export interface IPaymentWebhookVerifier {
    verifyWebhookSignature(
        payload: string,
        signature: string,
    ): boolean;
}