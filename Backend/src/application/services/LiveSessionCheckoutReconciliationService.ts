import {
    ILiveSessionCheckoutReconciliationService,
    ReconcileLiveSessionCheckoutInput,
    ReconcileLiveSessionCheckoutResult,
    CheckoutReconciliationUnresolvedReason,
} from "../interfaces/services/ILiveSessionCheckoutReconciliationService";

import {
    IPaymentReconciliationGateway,
    RazorpayReconciliationOrder,
} from "../interfaces/services/IPaymentReconciliationGateway";

import {
    ILiveSessionCheckoutOrderTransaction,
} from "../interfaces/services/ILiveSessionCheckoutOrderTransaction";

import {
    ILiveSessionCheckoutIntentRepository,
} from "../../domain/repositories/liveSessionRepositories/ILiveSessionCheckoutIntentRepository";

import {
    LiveSessionCheckoutIntent,
} from "../../domain/entities/LiveSessionCheckoutIntent";

import {
    LiveSessionCheckoutIntentPolicy,
} from "../../domain/policies/LiveSessionCheckoutIntentPolicy";

import {
    LiveSessionCheckoutIntentStatus,
} from "../../shared/enums/LiveSessionCheckoutIntentStatus";

import { ILogger } from "../interfaces/services/ILogger";

type OrderDiscoveryResult =
    | {
        status: "found";
        order: RazorpayReconciliationOrder;
    }
    | {
        status: "unresolved";
        reason: CheckoutReconciliationUnresolvedReason;
    };

export class LiveSessionCheckoutReconciliationService
    implements ILiveSessionCheckoutReconciliationService {

    constructor(
        private readonly _checkoutIntentRepository:
            ILiveSessionCheckoutIntentRepository,

        private readonly _paymentGateway:
            IPaymentReconciliationGateway,

        private readonly _orderTransaction:
            ILiveSessionCheckoutOrderTransaction,

        private readonly _logger: ILogger,
    ) {}

    // ============================================
    // RECONCILE CHECKOUT
    // ============================================

    async reconcile(
        input: ReconcileLiveSessionCheckoutInput,
    ): Promise<ReconcileLiveSessionCheckoutResult> {

        this.validateCheckoutIntentId(
            input.checkoutIntentId,
        );

        const checkoutIntentId =
            input.checkoutIntentId.toLowerCase();

        // ========================================
        // RETRIEVE CHECKOUT INTENT
        // ========================================

        const intent =
            await this._checkoutIntentRepository.findById(
                checkoutIntentId,
            );

        if (!intent) {
            return {
                status: "skipped",
                checkoutIntentId,
                reason: "checkout_not_found",
            };
        }

        // ========================================
        // CHECK RECONCILIATION ELIGIBILITY
        // ========================================

        if (
            intent.status !==
            LiveSessionCheckoutIntentStatus.RECONCILIATION_REQUIRED
        ) {
            return {
                status: "skipped",
                checkoutIntentId,
                reason: "checkout_not_eligible",
            };
        }

        this.validateCheckoutIntent(
            intent,
            checkoutIntentId,
        );

        // ========================================
        // DISCOVER EXTERNAL ORDER
        // ========================================

        const discovery =
            await this.discoverOrder(intent);

        if (discovery.status === "unresolved") {
            return this.unresolved(
                checkoutIntentId,
                discovery.reason,
            );
        }

        const order = discovery.order;

        // ========================================
        // VALIDATE ORDER CORRESPONDENCE
        // ========================================

        if (!this.matchesCheckoutIntent(intent, order)) {
            return this.unresolved(
                checkoutIntentId,
                "order_details_mismatch",
            );
        }

        // ========================================
        // RECOVER LOCAL ORDER AND PAYMENT
        // ========================================

        const persistenceResult =
            await this._orderTransaction.execute({
                checkoutIntentId,

                userId: intent.userId,

                razorpayOrder: {
                    id: order.id,
                    amount: order.amount,
                    currency: order.currency,
                    receipt: order.receipt,
                },
            });

        // ========================================
        // VALIDATE PERSISTENCE RESULT
        // ========================================

        const paymentId =
            persistenceResult.payment.paymentId;

        if (
            !paymentId ||

            persistenceResult.checkoutIntent.checkoutIntentId !==
                checkoutIntentId ||

            persistenceResult.checkoutIntent.paymentId !==
                paymentId ||

            persistenceResult.checkoutIntent.razorpayOrderId !==
                order.id ||

            persistenceResult.payment.razorpayOrderId !==
                order.id ||

            (
                persistenceResult.checkoutIntent.status !==
                    LiveSessionCheckoutIntentStatus.ORDER_CREATED &&

                persistenceResult.checkoutIntent.status !==
                    LiveSessionCheckoutIntentStatus.COMPLETED
            )
        ) {
            throw new Error(
                "Invalid checkout reconciliation persistence result",
            );
        }

        // ========================================
        // RECORD RECOVERY OUTCOME
        // ========================================

        this._logger.info(
            "Live session checkout order reconciled",
            {
                checkoutIntentId,
                paymentId,
                razorpayOrderId: order.id,
                gatewayOrderStatus: order.status,
                alreadyPersisted:
                    persistenceResult.alreadyPersisted,
            },
        );

        return {
            status: "recovered",

            checkoutIntentId,

            paymentId,

            razorpayOrderId: order.id,

            alreadyPersisted:
                persistenceResult.alreadyPersisted,
        };
    }

    // ============================================
    // DISCOVER RAZORPAY ORDER
    // ============================================

    private async discoverOrder(
        intent: LiveSessionCheckoutIntent,
    ): Promise<OrderDiscoveryResult> {

        // ========================================
        // KNOWN GATEWAY ORDER ID
        // ========================================

        if (intent.razorpayOrderId !== undefined) {
            const order =
                await this._paymentGateway.fetchOrder(
                    intent.razorpayOrderId,
                );

            return {
                status: "found",
                order,
            };
        }

        // ========================================
        // DISCOVER ORDER USING RECEIPT
        // ========================================

        const searchResult =
            await this._paymentGateway.findOrdersByReceipt(
                intent.receipt,
            );

        if (searchResult.potentiallyTruncated) {
            return {
                status: "unresolved",
                reason: "order_search_incomplete",
            };
        }

        if (searchResult.orders.length === 0) {
            return {
                status: "unresolved",
                reason: "order_not_found",
            };
        }

        if (searchResult.orders.length > 1) {
            return {
                status: "unresolved",
                reason: "multiple_orders_found",
            };
        }

        return {
            status: "found",
            order: searchResult.orders[0],
        };
    }

    // ============================================
    // VALIDATE EXTERNAL ORDER CORRESPONDENCE
    // ============================================

    private matchesCheckoutIntent(
        intent: LiveSessionCheckoutIntent,
        order: RazorpayReconciliationOrder,
    ): boolean {

        return (
            typeof order.id === "string" &&

            /^order_[a-zA-Z0-9]+$/.test(order.id) &&

            Number.isSafeInteger(order.amount) &&

            order.amount === intent.amount &&

            order.currency === intent.currency &&

            order.receipt === intent.receipt &&

            (
                intent.razorpayOrderId === undefined ||

                intent.razorpayOrderId === order.id
            )
        );
    }

    // ============================================
    // VALIDATE INTERNAL CHECKOUT STATE
    // ============================================

    private validateCheckoutIntent(
        intent: LiveSessionCheckoutIntent,
        checkoutIntentId: string,
    ): void {

        if (
            intent.checkoutIntentId !== checkoutIntentId ||

            typeof intent.userId !== "string" ||

            !/^[a-fA-F0-9]{24}$/.test(intent.userId)
        ) {
            throw new Error(
                "Invalid reconciliation checkout identity",
            );
        }

        if (
            !(intent.gatewayRequestStartedAt instanceof Date) ||

            !Number.isFinite(
                intent.gatewayRequestStartedAt.getTime(),
            ) ||

            !(intent.reconciliationRequiredAt instanceof Date) ||

            !Number.isFinite(
                intent.reconciliationRequiredAt.getTime(),
            )
        ) {
            throw new Error(
                "Invalid checkout reconciliation timestamps",
            );
        }

        if (
            intent.paymentId !== undefined ||

            intent.orderCreatedAt !== undefined ||

            intent.completedAt !== undefined ||

            intent.failedAt !== undefined
        ) {
            throw new Error(
                "Checkout contains inconsistent reconciliation state",
            );
        }

        if (
            intent.razorpayOrderId !== undefined &&

            (
                typeof intent.razorpayOrderId !== "string" ||

                !/^order_[a-zA-Z0-9]+$/.test(
                    intent.razorpayOrderId,
                )
            )
        ) {
            throw new Error(
                "Invalid stored Razorpay order identity",
            );
        }

        LiveSessionCheckoutIntentPolicy.validatePricing(
            intent.amount,
            intent.currency,
        );

        LiveSessionCheckoutIntentPolicy.validateReceipt(
            intent.receipt,
            intent.reservationAttemptId,
        );
    }

    // ============================================
    // BUILD UNRESOLVED RESULT
    // ============================================

    private unresolved(
        checkoutIntentId: string,
        reason: CheckoutReconciliationUnresolvedReason,
    ): ReconcileLiveSessionCheckoutResult {

        this._logger.warn(
            "Live session checkout remains unresolved",
            {
                checkoutIntentId,
                reason,
            },
        );

        return {
            status: "unresolved",
            checkoutIntentId,
            reason,
        };
    }

    // ============================================
    // VALIDATE INPUT IDENTITY
    // ============================================

    private validateCheckoutIntentId(
        checkoutIntentId: string,
    ): void {

        if (
            typeof checkoutIntentId !== "string" ||

            !/^[a-fA-F0-9]{24}$/.test(checkoutIntentId)
        ) {
            throw new Error(
                "Invalid checkout reconciliation identity",
            );
        }
    }
}