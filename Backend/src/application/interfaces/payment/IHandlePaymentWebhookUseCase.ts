export interface HandlePaymentWebhookInput {
  rawBody: string;
  signature: string;
}

export interface IHandlePaymentWebhookUseCase {
  execute(input: HandlePaymentWebhookInput): Promise<void>;
}
