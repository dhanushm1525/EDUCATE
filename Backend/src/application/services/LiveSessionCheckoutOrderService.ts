import {
    CreateLiveSessionCheckoutOrderInput,
    CreateLiveSessionCheckoutOrderResult,
    ILiveSessionCheckoutOrderService,
} from "../interfaces/services/ILiveSessionCheckoutOrderService";
import { ILiveSessionCheckoutClaimTransaction } from "../interfaces/services/ILiveSessionCheckoutClaimTransaction";
import { ILiveSessionCheckoutAuthorizationTransaction } from "../interfaces/services/ILiveSessionCheckoutAuthorizationTransaction";
import {
    ILiveSessionCheckoutOrderTransaction,
    PersistLiveSessionCheckoutOrderResult,
} from "../interfaces/services/ILiveSessionCheckoutOrderTransaction";
import { ILiveSessionCheckoutRecoveryService } from "../interfaces/services/ILiveSessionCheckoutRecoveryService";
import { IPaymentOrderGateway } from "../interfaces/services/IPaymentOrderGateway";
import type { RazorpayOrder } from "../interfaces/services/IPaymentGateway";
import { IPaymentRepository } from "../../domain/repositories/paymentRepositories/IPaymentRepository";
import { LiveSessionCheckoutIntent } from "../../domain/entities/LiveSessionCheckoutIntent";
import {
    Payment,
    LiveSessionPayment,
    PaymentStatus,
} from "../../domain/entities/Payment";
import { LiveSessionCheckoutIntentPolicy } from "../../domain/policies/LiveSessionCheckoutIntentPolicy";
import { LiveSessionCheckoutIntentStatus } from "../../shared/enums/LiveSessionCheckoutIntentStatus";
import { RevenueSourceType } from "../../shared/enums/RevenueSourceType";
import { HttpStatusCode } from "../../shared/enums/HttpStatusCode";
import { AppError } from "../../shared/errors/AppError";

export class LiveSessionCheckoutOrderService
    implements ILiveSessionCheckoutOrderService {
    constructor(
        private readonly _claimTransaction: ILiveSessionCheckoutClaimTransaction,
        private readonly _authorizationTransaction: ILiveSessionCheckoutAuthorizationTransaction,
        private readonly _orderTransaction: ILiveSessionCheckoutOrderTransaction,
        private readonly _paymentGateway: IPaymentOrderGateway,
        private readonly _paymentRepository: IPaymentRepository,
        private readonly _recoveryService: ILiveSessionCheckoutRecoveryService,
    ) {}

    async execute(
        input: CreateLiveSessionCheckoutOrderInput,
    ): Promise<CreateLiveSessionCheckoutOrderResult> {
        // ============================================
        // CLAIM CHECKOUT
        // ============================================
        const claimResult = await this._claimTransaction.execute(input);
        const { checkoutIntent } = claimResult;
        const checkoutIntentId = this.requireCheckoutIntentId(checkoutIntent);

        // ============================================
        // AUTHORIZE GATEWAY REQUEST
        // ============================================
        const authorizationResult = await this._authorizationTransaction.execute({
            checkoutIntentId,
            userId: checkoutIntent.userId,
        });
        const authorizedIntent = authorizationResult.checkoutIntent;

        // ============================================
        // HANDLE EXISTING CHECKOUT
        // ============================================
        if (!authorizationResult.authorized) {
            return this.handleExistingCheckout(input, authorizedIntent);
        }

        // ============================================
        // VALIDATE AUTHORIZED INTENT
        // ============================================
        if (
            authorizedIntent.status !== LiveSessionCheckoutIntentStatus.CREATING ||
            !authorizedIntent.gatewayRequestStartedAt ||
            authorizedIntent.checkoutIntentId !== checkoutIntentId
        ) {
            throw new AppError(
                "Invalid gateway authorization state",
                HttpStatusCode.INTERNAL_SERVER_ERROR,
            );
        }

        // ============================================
        // CREATE AND PERSIST EXTERNAL ORDER
        // ============================================
        const persistenceResult = await this.createAndPersistOrder(authorizedIntent);

        // ============================================
        // RECHECK CHECKOUT ELIGIBILITY
        // ============================================
        const currentIntent = await this.revalidateCheckout(
            input,
            persistenceResult.checkoutIntent,
        );

        // ============================================
        // RETRIEVE CURRENT PAYMENT STATE
        // ============================================
        const payment = await this.getCheckoutPayment(currentIntent);

        return this.buildResult(
            currentIntent,
            payment,
            persistenceResult.alreadyPersisted,
        );
    }

    // ============================================
    // CREATE AND PERSIST ORDER WITH RECOVERY
    // ============================================
    private async createAndPersistOrder(
        checkoutIntent: LiveSessionCheckoutIntent,
    ): Promise<PersistLiveSessionCheckoutOrderResult> {
        const checkoutIntentId = this.requireCheckoutIntentId(checkoutIntent);
        let razorpayOrder: RazorpayOrder | undefined;
        let failureReason = "Reservation expired after gateway authorization";

        try {
            // ========================================
            // RECHECK RESERVATION EXPIRATION
            // ========================================
            if (LiveSessionCheckoutIntentPolicy.isReservationExpired(checkoutIntent)) {
                throw new AppError(
                    "Reservation expired before gateway order creation",
                    HttpStatusCode.CONFLICT,
                );
            }

            // ========================================
            // CREATE EXTERNAL GATEWAY ORDER
            // ========================================
            failureReason = "Gateway order creation outcome is uncertain";
            razorpayOrder = await this._paymentGateway.createOrder(
                checkoutIntent.amount,
                checkoutIntent.currency,
                checkoutIntent.receipt,
            );

            // ========================================
            // PERSIST ORDER AND PAYMENT
            // ========================================
            failureReason = "Gateway order persistence failed";
            return await this._orderTransaction.execute({
                checkoutIntentId,
                userId: checkoutIntent.userId,
                razorpayOrder,
            });
        } catch (error: unknown) {
            // ========================================
            // ATTEMPT CHECKOUT RECOVERY
            // ========================================
            try {
                await this._recoveryService.recover({
                    checkoutIntentId,
                    reason: failureReason,
                    razorpayOrder,
                });
            } catch {
                // Recovery must never replace the original checkout exception.
                // The durable checkout intent remains available for background reconciliation.
            }

            // ========================================
            // PROPAGATE ORIGINAL ERROR
            // ========================================
            throw error;
        }
    }

    // ============================================
    // HANDLE EXISTING CHECKOUT
    // ============================================
    private async handleExistingCheckout(
        input: CreateLiveSessionCheckoutOrderInput,
        checkoutIntent: LiveSessionCheckoutIntent,
    ): Promise<CreateLiveSessionCheckoutOrderResult> {
        switch (checkoutIntent.status) {
            case LiveSessionCheckoutIntentStatus.ORDER_CREATED: {
                const currentIntent = await this.revalidateCheckout(
                    input,
                    checkoutIntent,
                );
                const payment = await this.getCheckoutPayment(currentIntent);

                return this.buildResult(currentIntent, payment, true);
            }

            case LiveSessionCheckoutIntentStatus.CREATING:
                throw new AppError(
                    "Checkout order creation is already in progress",
                    HttpStatusCode.CONFLICT,
                );

            case LiveSessionCheckoutIntentStatus.RECONCILIATION_REQUIRED:
                throw new AppError(
                    "Checkout requires payment reconciliation",
                    HttpStatusCode.CONFLICT,
                );

            case LiveSessionCheckoutIntentStatus.COMPLETED:
                throw new AppError(
                    "Checkout payment has already been completed",
                    HttpStatusCode.CONFLICT,
                );

            case LiveSessionCheckoutIntentStatus.FAILED:
                throw new AppError(
                    "Checkout has failed and requires reservation recovery",
                    HttpStatusCode.CONFLICT,
                );

            default:
                throw new AppError(
                    "Checkout is not eligible for order creation",
                    HttpStatusCode.CONFLICT,
                );
        }
    }

    // ============================================
    // REVALIDATE CHECKOUT
    // ============================================
    private async revalidateCheckout(
        input: CreateLiveSessionCheckoutOrderInput,
        expectedIntent: LiveSessionCheckoutIntent,
    ): Promise<LiveSessionCheckoutIntent> {
        const claimResult = await this._claimTransaction.execute(input);
        const currentIntent = claimResult.checkoutIntent;

        if (
            !claimResult.alreadyClaimed ||
            !currentIntent.checkoutIntentId ||
            currentIntent.checkoutIntentId !== expectedIntent.checkoutIntentId ||
            currentIntent.bookingId !== expectedIntent.bookingId ||
            currentIntent.reservationAttemptId !== expectedIntent.reservationAttemptId ||
            currentIntent.paymentId !== expectedIntent.paymentId ||
            currentIntent.razorpayOrderId !== expectedIntent.razorpayOrderId
        ) {
            throw new AppError(
                "Checkout identity changed during order creation",
                HttpStatusCode.CONFLICT,
            );
        }

        if (!LiveSessionCheckoutIntentPolicy.canReuseOrder(currentIntent)) {
            throw new AppError(
                "Checkout order is no longer available",
                HttpStatusCode.CONFLICT,
            );
        }

        return currentIntent;
    }

    // ============================================
    // RETRIEVE CHECKOUT PAYMENT
    // ============================================
    private async getCheckoutPayment(
        checkoutIntent: LiveSessionCheckoutIntent,
    ): Promise<LiveSessionPayment> {
        if (!checkoutIntent.paymentId) {
            throw new AppError(
                "Checkout payment reference is missing",
                HttpStatusCode.INTERNAL_SERVER_ERROR,
            );
        }

        const payment = await this._paymentRepository.findByReservationAttemptId(
            checkoutIntent.reservationAttemptId,
        );

        if (!payment) {
            throw new AppError(
                "Checkout payment record was not found",
                HttpStatusCode.INTERNAL_SERVER_ERROR,
            );
        }

        return this.validatePayment(payment, checkoutIntent);
    }

    // ============================================
    // VALIDATE PAYMENT CONSISTENCY
    // ============================================
    private validatePayment(
        payment: Payment,
        checkoutIntent: LiveSessionCheckoutIntent,
    ): LiveSessionPayment {
        if (payment.sourceType !== RevenueSourceType.LIVE_CLASS) {
            throw new AppError(
                "Invalid checkout payment source",
                HttpStatusCode.INTERNAL_SERVER_ERROR,
            );
        }

        if (
            !payment.paymentId ||
            payment.paymentId !== checkoutIntent.paymentId ||
            payment.userId !== checkoutIntent.userId ||
            payment.sourceId !== checkoutIntent.liveSessionId ||
            payment.liveSessionId !== checkoutIntent.liveSessionId ||
            payment.bookingId !== checkoutIntent.bookingId ||
            payment.reservationAttemptId !== checkoutIntent.reservationAttemptId ||
            payment.razorpayOrderId !== checkoutIntent.razorpayOrderId ||
            payment.amount !== checkoutIntent.amount ||
            payment.currency !== checkoutIntent.currency ||
            payment.originalAmount !== checkoutIntent.amount ||
            payment.discountAmount !== 0
        ) {
            throw new AppError(
                "Checkout payment information is inconsistent",
                HttpStatusCode.INTERNAL_SERVER_ERROR,
            );
        }

        if (
            payment.status !== PaymentStatus.CREATED ||
            payment.razorpayPaymentId !== undefined ||
            payment.paidAt !== undefined
        ) {
            throw new AppError(
                "Payment is no longer eligible for checkout",
                HttpStatusCode.CONFLICT,
            );
        }

        return payment;
    }

    // ============================================
    // REQUIRE CHECKOUT IDENTITY
    // ============================================
    private requireCheckoutIntentId(
        checkoutIntent: LiveSessionCheckoutIntent,
    ): string {
        if (!checkoutIntent.checkoutIntentId) {
            throw new AppError(
                "Checkout intent identity is missing",
                HttpStatusCode.INTERNAL_SERVER_ERROR,
            );
        }

        return checkoutIntent.checkoutIntentId;
    }

    // ============================================
    // BUILD CHECKOUT RESULT
    // ============================================
    private buildResult(
        checkoutIntent: LiveSessionCheckoutIntent,
        payment: LiveSessionPayment,
        alreadyCreated: boolean,
    ): CreateLiveSessionCheckoutOrderResult {
        const checkoutIntentId = this.requireCheckoutIntentId(checkoutIntent);

        if (
            !payment.paymentId ||
            !checkoutIntent.razorpayOrderId ||
            !LiveSessionCheckoutIntentPolicy.canReuseOrder(checkoutIntent)
        ) {
            throw new AppError(
                "Checkout order is no longer available",
                HttpStatusCode.CONFLICT,
            );
        }

        return {
            checkoutIntentId,
            bookingId: checkoutIntent.bookingId,
            liveSessionId: checkoutIntent.liveSessionId,
            reservationAttemptId: checkoutIntent.reservationAttemptId,
            paymentId: payment.paymentId,
            razorpayOrderId: checkoutIntent.razorpayOrderId,
            amount: checkoutIntent.amount,
            currency: checkoutIntent.currency,
            reservationExpiresAt: checkoutIntent.reservationExpiresAt,
            alreadyCreated,
        };
    }
}