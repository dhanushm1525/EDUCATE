
import {
  HandlePaymentWebhookInput,
  IHandlePaymentWebhookUseCase,
} from "../../interfaces/payment/IHandlePaymentWebhookUseCase";

import { IPaymentRepository } from "../../../domain/repositories/paymentRepositories/IPaymentRepository";
import { IPaymentGateway } from "../../interfaces/services/IPaymentGateway";
import { IPaidEnrollmentTransaction } from "../../interfaces/services/IPaidEnrollmentTransaction";

import { PaymentStatus } from "../../../domain/entities/Payment";
import { AppError } from "../../../shared/errors/AppError";
import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class HandlePaymentWebhookUseCase
  implements IHandlePaymentWebhookUseCase
{
  constructor(
    private readonly _paymentRepository: IPaymentRepository,
    private readonly _paymentGateway: IPaymentGateway,
    private readonly _paidEnrollmentTransaction: IPaidEnrollmentTransaction,
  ) {}

  async execute(input: HandlePaymentWebhookInput): Promise<void> {
    // 1. Verify webhook signature using the original raw body.
    const isSignatureValid = this._paymentGateway.verifyWebhookSignature(
      input.rawBody,
      input.signature,
    );

    if (!isSignatureValid) {
      throw new AppError(
        "Invalid Razorpay webhook signature",
        HttpStatusCode.BAD_REQUEST,
      );
    }

    // 2. Parse the verified webhook payload.
    let payload: {
      event?: string;
      payload?: {
        payment?: {
          entity?: {
            id?: string;
            order_id?: string;
            amount?: number;
            currency?: string;
            status?: string;
          };
        };
      };
    };

    try {
      payload = JSON.parse(input.rawBody);
    } catch {
      throw new AppError(
        "Invalid Razorpay webhook payload",
        HttpStatusCode.BAD_REQUEST,
      );
    }

    // 3. Ignore events that are not captured payments.
    if (payload.event !== "payment.captured") {
      return;
    }

    const razorpayPayment = payload.payload?.payment?.entity;

    if (
      !razorpayPayment?.id ||
      !razorpayPayment.order_id ||
      typeof razorpayPayment.amount !== "number" ||
      !razorpayPayment.currency ||
      razorpayPayment.status !== "captured"
    ) {
      throw new AppError(
        "Invalid captured payment details in webhook",
        HttpStatusCode.BAD_REQUEST,
      );
    }

    // 4. Find our payment record using the Razorpay order ID.
    const payment = await this._paymentRepository.findByRazorpayOrderId(
      razorpayPayment.order_id,
    );

    if (!payment || !payment.paymentId) {
      throw new Error("Payment record not found for webhook order");
    }

    // 5. Validate amount and currency.
    if (
      payment.amount !== razorpayPayment.amount ||
      payment.currency !== razorpayPayment.currency
    ) {
      throw new AppError(
        "Webhook payment amount or currency mismatch",
        HttpStatusCode.BAD_REQUEST,
      );
    }

    // 6. Validate payment status BEFORE executing the transaction.
    if (
      payment.status !== PaymentStatus.CREATED &&
      payment.status !== PaymentStatus.PROCESSING &&
      payment.status !== PaymentStatus.PAID
    ) {
      throw new AppError(
        "Payment is not eligible for webhook completion",
        HttpStatusCode.BAD_REQUEST,
      );
    }

    // 7. Complete enrollment atomically and idempotently.
    await this._paidEnrollmentTransaction.execute({
      paymentRecordId: payment.paymentId,
      razorpayPaymentId: razorpayPayment.id,
      userId: payment.userId,
      courseId: payment.courseId,
    });
  }
}
