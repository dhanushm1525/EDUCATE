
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

export interface IPaymentGateway {
  createOrder(
    amount: number,
    currency: string,
    receipt: string,
  ): Promise<RazorpayOrder>;

  fetchPayment(paymentId: string): Promise<RazorpayPayment>;

  verifyPaymentSignature(
    orderId: string,
    paymentId: string,
    signature: string,
  ): boolean;

  verifyWebhookSignature(
    payload: string,
    signature: string,
  ): boolean;
}
