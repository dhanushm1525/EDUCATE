import { useRef, useState } from "react";

import { isAxiosError } from "axios";

import { subscriptionService } from "../services/subscription.service";

import { useToastStore } from "../store/toastStore";

import { getApiErrorMessage } from "../utils/apiError";

import { loadRazorpayCheckout } from "../utils/razorpay";

import type {
    SubscriptionPlan,
    SubscriptionPurchaseResult,
    RefreshSubscriptionPaymentResult,
    CreateSubscriptionOrderResult,
} from "../types/subscription";

// ============================================
// WALLET REQUEST
// ============================================

interface WalletCheckoutRequest {
    planId: string;

    expectedAmount: number;

    requestId: string;
}

// ============================================
// READ PREVIOUS WALLET REQUEST
// ============================================

function readWalletRequest(
    storageKey: string,
): WalletCheckoutRequest | null {
    try {
        const raw = localStorage.getItem(storageKey);

        if (!raw) {
            return null;
        }

        const request = JSON.parse(raw) as WalletCheckoutRequest;

        if (
            typeof request.planId !== "string" ||
            !/^[a-f\d]{24}$/i.test(request.planId) ||
            typeof request.requestId !== "string" ||
            !/^[a-f\d]{8}-[a-f\d]{4}-4[a-f\d]{3}-[89ab][a-f\d]{3}-[a-f\d]{12}$/i.test(
                request.requestId,
            ) ||
            !Number.isSafeInteger(request.expectedAmount) ||
            request.expectedAmount <= 0
        ) {
            return null;
        }

        return request;
    } catch {
        return null;
    }
}

// ============================================
// SUBSCRIPTION CHECKOUT HOOK
// ============================================

export function useSubscriptionCheckout(
    userId: string,

    onChanged: () => void,
) {
    const addToast = useToastStore(
        (state) => state.addToast,
    );

    const storageKey =
        `educate:subscription-wallet-request:${userId}`;

    const checkoutLockRef = useRef(false);

    const [isProcessing, setIsProcessing] = useState(false);

    const [errorMessage, setErrorMessage] =
        useState<string | null>(null);

    const [pendingWalletRequest, setPendingWalletRequest] =
        useState<WalletCheckoutRequest | null>(() =>
            readWalletRequest(storageKey),
        );

    // ============================================
    // CHECKOUT LOCK
    // ============================================

    const acquireCheckout = (): boolean => {
        if (checkoutLockRef.current) {
            return false;
        }

        checkoutLockRef.current = true;

        setIsProcessing(true);

        setErrorMessage(null);

        return true;
    };

    const releaseCheckout = (): void => {
        checkoutLockRef.current = false;

        setIsProcessing(false);

        onChanged();
    };

    // ============================================
    // CLEAR COMPLETED WALLET REQUEST
    // ============================================

    const clearWalletRequest = (): void => {
        localStorage.removeItem(storageKey);

        setPendingWalletRequest(null);
    };

    // ============================================
    // VALIDATE PURCHASE RESULT
    // ============================================

    const validatePurchaseResult = (
        result: SubscriptionPurchaseResult,

        planId: string,

        amount: number,

        method: "wallet" | "razorpay",
    ): void => {
        const paymentMethod =
            result.payment.paymentMethod ?? "razorpay";

        if (
            result.payment.sourceType !== "subscription" ||
            result.payment.sourceId !== planId ||
            result.payment.userId !== userId ||
            result.payment.status !== "paid" ||
            result.payment.amount !== amount ||
            result.payment.currency !== "INR" ||
            paymentMethod !== method ||
            result.subscription.userId !== userId
        ) {
            throw new Error(
                "Purchase could not be confirmed. Check payment history before retrying.",
            );
        }
    };

    // ============================================
    // HANDLE PAYMENT RECOVERY RESULT
    // ============================================

    const handleRecoveryResult = (
        result: RefreshSubscriptionPaymentResult,
    ): void => {
        switch (result.status) {
            case "paid":
                addToast(
                    "Subscription payment confirmed successfully.",
                    "success",
                );

                break;

            case "cancelled":
                addToast(
                    "Checkout cancelled. You can choose another payment method.",
                    "info",
                );

                break;

            case "refunded":
                addToast(
                    "Subscription payment has been refunded.",
                    "success",
                );

                break;

            case "pending":
                addToast(
                    "Payment has not been confirmed yet.",
                    "info",
                );

                break;

            case "unresolved":
                setErrorMessage(
                    "Payment requires reconciliation. Check your payment history before retrying.",
                );

                break;
        }
    };

    // ============================================
    // PURCHASE SUBSCRIPTION WITH WALLET
    // ============================================

    const purchaseWithWallet = async (
        planId: string,

        expectedAmount: number,
    ): Promise<void> => {
        if (!acquireCheckout()) {
            return;
        }

        try {
            if (
                !Number.isSafeInteger(expectedAmount) ||
                expectedAmount <= 0
            ) {
                throw new Error("Invalid subscription amount");
            }

            let request = readWalletRequest(storageKey);

            // Do not switch to another purchase while an
            // earlier wallet purchase is unresolved.

            if (
                request &&
                (
                    request.planId !== planId ||
                    request.expectedAmount !== expectedAmount
                )
            ) {
                throw new Error(
                    "Resolve the previous wallet purchase before starting a new one.",
                );
            }

            if (!request) {
                request = {
                    planId,

                    expectedAmount,

                    requestId: crypto.randomUUID(),
                };

                // Persist the identity before submitting
                // the financial request.

                localStorage.setItem(
                    storageKey,

                    JSON.stringify(request),
                );
            }

            setPendingWalletRequest(request);

            const result =
                await subscriptionService.purchaseWithWallet({
                    planId: request.planId,

                    requestId: request.requestId,

                    expectedAmount: request.expectedAmount,
                });

            validatePurchaseResult(
                result,

                request.planId,

                request.expectedAmount,

                "wallet",
            );

            clearWalletRequest();

            addToast(
                result.alreadyCompleted
                    ? "Your subscription payment was already completed."
                    : "Premium subscription activated successfully.",

                "success",
            );
        } catch (error: unknown) {
            // Explicit, non-success business responses
            // are treated as rejected requests.
            // Ambiguous network and server failures retain
            // the request ID for an idempotent retry.

            if (isAxiosError(error)) {
                const status = error.response?.status;

                if (
                    status === 400 ||
                    status === 403 ||
                    status === 404 ||
                    status === 409 ||
                    status === 422
                ) {
                    clearWalletRequest();
                }
            }

            setErrorMessage(
                getApiErrorMessage(error),
            );
        } finally {
            releaseCheckout();
        }
    };

    // ============================================
    // RETRY EXISTING WALLET REQUEST
    // ============================================

    const retryWalletPurchase = async (): Promise<void> => {
        const request = readWalletRequest(storageKey);

        if (!request) {
            setPendingWalletRequest(null);
            return;
        }

        await purchaseWithWallet(
            request.planId,

            request.expectedAmount,
        );
    };

    // ============================================
    // PURCHASE SUBSCRIPTION WITH RAZORPAY
    // ============================================

    const purchaseWithRazorpay = async (
        plan: SubscriptionPlan,
    ): Promise<void> => {
        if (!acquireCheckout()) {
            return;
        }

        let order: CreateSubscriptionOrderResult | null = null;

        try {
            // ==========================================
            // PREVENT UNRESOLVED WALLET PURCHASE SWITCH
            // ==========================================

            if (readWalletRequest(storageKey)) {
                throw new Error(
                    "Resolve your previous wallet purchase before using Razorpay.",
                );
            }

            // ==========================================
            // LOAD EXISTING RAZORPAY SDK
            // ==========================================

            await loadRazorpayCheckout();

            const Razorpay = window.Razorpay;

            if (!Razorpay) {
                throw new Error(
                    "Razorpay Checkout is unavailable",
                );
            }

            // ==========================================
            // CREATE PAYMENT ORDER
            // ==========================================

            order = await subscriptionService.createOrder({
                planId: plan.planId,

                expectedAmount: plan.price,
            });

            const checkoutOrder = order;

            if (
                checkoutOrder.planId !== plan.planId ||
                checkoutOrder.amount !== plan.price ||
                checkoutOrder.currency !== "INR" ||
                !checkoutOrder.paymentId ||
                !checkoutOrder.razorpayOrderId ||
                !checkoutOrder.keyId
            ) {
                throw new Error(
                    "Subscription checkout details changed. Please refresh.",
                );
            }

            // ==========================================
            // HANDLE CHECKOUT LIFECYCLE
            // ==========================================

            await new Promise<void>((resolve, reject) => {
                let settled = false;

                const checkout = new Razorpay({
                    key: checkoutOrder.keyId,

                    amount: checkoutOrder.amount,

                    currency: checkoutOrder.currency,

                    name: "EDUCATE",

                    description: plan.name,

                    order_id: checkoutOrder.razorpayOrderId,

                    // ======================================
                    // PAYMENT SUCCESS
                    // ======================================

                    handler: (response) => {
                        if (settled) {
                            return;
                        }

                        settled = true;

                        setErrorMessage(null);

                        void (async () => {
                            try {
                                const result =
                                    await subscriptionService.verifyPayment({
                                        razorpayOrderId:
                                            response.razorpay_order_id,

                                        razorpayPaymentId:
                                            response.razorpay_payment_id,

                                        razorpaySignature:
                                            response.razorpay_signature,
                                    });

                                validatePurchaseResult(
                                    result,

                                    plan.planId,

                                    plan.price,

                                    "razorpay",
                                );

                                addToast(
                                    "Premium subscription activated successfully.",

                                    "success",
                                );
                            } catch (error: unknown) {
                                // Verification may have completed
                                // even if its response was lost.

                                try {
                                    const recovered =
                                        await subscriptionService.refreshPayment(
                                            checkoutOrder.paymentId,
                                        );

                                    handleRecoveryResult(recovered);

                                    if (
                                        recovered.status !== "paid" &&
                                        recovered.status !== "refunded"
                                    ) {
                                        setErrorMessage(
                                            "Payment confirmation is pending. Check your payment history.",
                                        );
                                    }
                                } catch {
                                    setErrorMessage(
                                        `${getApiErrorMessage(error)} Check payment history before retrying.`,
                                    );
                                }
                            } finally {
                                resolve();
                            }
                        })();
                    },

                    // ======================================
                    // CHECKOUT CANCELLATION
                    // ======================================

                    modal: {
                        ondismiss: () => {
                            if (settled) {
                                return;
                            }

                            settled = true;

                            void (async () => {
                                try {
                                    const result =
                                        await subscriptionService.cancelPayment(
                                            checkoutOrder.paymentId,
                                        );

                                    handleRecoveryResult(result);
                                } catch (error: unknown) {
                                    setErrorMessage(
                                        `${getApiErrorMessage(error)} Resolve the existing checkout in payment history.`,
                                    );
                                } finally {
                                    resolve();
                                }
                            })();
                        },
                    },

                    theme: {
                        color: "#4f46e5",
                    },
                });

                // The checkout remains active when Razorpay
                // permits the learner to retry a failed attempt.

                checkout.on("payment.failed", (response) => {
                    if (settled) {
                        return;
                    }

                    setErrorMessage(
                        response.error.description ||
                        response.error.reason ||
                        "Payment attempt failed.",
                    );
                });

                try {
                    checkout.open();
                } catch (error) {
                    settled = true;

                    reject(error);
                }
            });
        } catch (error: unknown) {
            setErrorMessage(
                getApiErrorMessage(error),
            );

            // If an order was created but Checkout could
            // not open, attempt safe backend cancellation.

            if (order?.paymentId) {
                try {
                    const result =
                        await subscriptionService.cancelPayment(
                            order.paymentId,
                        );

                    handleRecoveryResult(result);
                } catch {
                    setErrorMessage(
                        "Checkout could not be cancelled. Resolve it using payment history.",
                    );
                }
            }
        } finally {
            releaseCheckout();
        }
    };

    // ============================================
    // REFRESH OR CANCEL EXISTING PAYMENT
    // ============================================

    const reconcilePayment = async (
        paymentId: string,

        action: "refresh" | "cancel",
    ): Promise<void> => {
        if (!acquireCheckout()) {
            return;
        }

        try {
            const result =
                action === "cancel"
                    ? await subscriptionService.cancelPayment(paymentId)
                    : await subscriptionService.refreshPayment(paymentId);

            handleRecoveryResult(result);
        } catch (error: unknown) {
            setErrorMessage(
                getApiErrorMessage(error),
            );
        } finally {
            releaseCheckout();
        }
    };

    return {
        isProcessing,

        errorMessage,

        pendingWalletRequest,

        clearError: () => setErrorMessage(null),

        purchaseWithWallet,

        retryWalletPurchase,

        purchaseWithRazorpay,

        reconcilePayment,
    };
}