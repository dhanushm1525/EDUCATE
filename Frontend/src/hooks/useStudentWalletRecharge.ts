import {
    useEffect,
    useRef,
    useState,
} from "react";

import { studentWalletService } from "../services/studentWallet.service";

import { useAuthStore } from "../store/authStore";

import { loadRazorpayCheckout } from "../utils/razorpay";

import { getApiErrorMessage } from "../utils/apiError";

import {
    STUDENT_WALLET_RECHARGE_LIMITS,
} from "../constants/studentWallet";

import {
    generateStudentWalletRechargeRequestId,
} from "../utils/studentWallet";

import type {
    VerifyStudentWalletRechargeInput,
} from "../types/studentWallet";

// ============================================
// RECHARGE OPERATION STATUS
// ============================================

export type StudentWalletRechargeOperationStatus =
    | "idle"
    | "creating_order"
    | "checkout_open"
    | "verifying"
    | "processing"
    | "success"
    | "error";

// ============================================
// PENDING RECHARGE STATE
// ============================================

interface PendingRecharge {
    requestId: string;

    amount: number;

    paymentSubmitted: boolean;
}

// ============================================
// HOOK OPTIONS
// ============================================

interface UseStudentWalletRechargeOptions {
    userId: string;

    onSuccess: () => void;
}

// ============================================
// SESSION STORAGE HELPERS
// ============================================

const getStorageKey = (
    userId: string,
): string => {
    return `educate:student-wallet:recharge:${userId}`;
};

function readPendingRecharge(
    userId: string,
): PendingRecharge | null {
    try {
        const stored =
            sessionStorage.getItem(
                getStorageKey(userId),
            );

        if (!stored) {
            return null;
        }

        const value = JSON.parse(
            stored,
        ) as Partial<PendingRecharge>;

        if (
            typeof value.requestId !== "string" ||
            !/^[a-f\d]{8}-[a-f\d]{4}-4[a-f\d]{3}-[89ab][a-f\d]{3}-[a-f\d]{12}$/i.test(
                value.requestId,
            ) ||
            typeof value.amount !== "number" ||
            !Number.isSafeInteger(value.amount) ||
            value.amount <
            STUDENT_WALLET_RECHARGE_LIMITS.MIN_AMOUNT ||
            value.amount >
            STUDENT_WALLET_RECHARGE_LIMITS.MAX_AMOUNT ||
            typeof value.paymentSubmitted !== "boolean"
        ) {
            return null;
        }

        return {
            requestId: value.requestId,

            amount: value.amount,

            paymentSubmitted:
                value.paymentSubmitted,
        };
    } catch {
        return null;
    }
}

function writePendingRecharge(
    userId: string,

    recharge: PendingRecharge | null,
): void {
    try {
        const key = getStorageKey(userId);

        if (recharge) {
            sessionStorage.setItem(
                key,

                JSON.stringify(recharge),
            );
        } else {
            sessionStorage.removeItem(key);
        }
    } catch {
        // The in-memory recharge state remains
        // available if session storage is unavailable.
    }
}

// ============================================
// STUDENT WALLET RECHARGE HOOK
// ============================================

export function useStudentWalletRecharge({
    userId,

    onSuccess,
}: UseStudentWalletRechargeOptions) {
    // ============================================
    // RECHARGE STATE
    // ============================================

    const [pendingRecharge, setPendingRecharge] =
        useState<PendingRecharge | null>(
            () => readPendingRecharge(userId),
        );

    const [status, setStatus] =
        useState<StudentWalletRechargeOperationStatus>(
            "idle",
        );

    const [errorMessage, setErrorMessage] =
        useState<string | null>(null);

    const [successMessage, setSuccessMessage] =
        useState<string | null>(null);

    // ============================================
    // CHECKOUT REFERENCES
    // ============================================

    const pendingRechargeRef =
        useRef(pendingRecharge);

    const operationLockRef = useRef(false);

    const mountedRef = useRef(false);

    const checkoutRef =
        useRef<RazorpayCheckoutInstance | null>(
            null,
        );

    const verificationInputRef =
        useRef<VerifyStudentWalletRechargeInput | null>(
            null,
        );

    // ============================================
    // COMPONENT LIFECYCLE
    // ============================================

    useEffect(() => {
        mountedRef.current = true;

        return () => {
            mountedRef.current = false;

            try {
                checkoutRef.current?.close();
            } catch {
                // Checkout may already be closed.
            }

            checkoutRef.current = null;
        };
    }, []);

    // ============================================
    // CHECK CURRENT AUTHENTICATED USER
    // ============================================

    const isCurrentUser = (): boolean => {
        const auth = useAuthStore.getState();

        return (
            mountedRef.current &&
            auth.isAuthenticated &&
            auth.user?.id === userId
        );
    };

    // ============================================
    // SAVE PENDING RECHARGE
    // ============================================

    const savePendingRecharge = (
        recharge: PendingRecharge | null,
    ): void => {
        pendingRechargeRef.current = recharge;

        writePendingRecharge(
            userId,

            recharge,
        );

        if (isCurrentUser()) {
            setPendingRecharge(recharge);
        }
    };

    // ============================================
    // RELEASE OPERATION LOCK
    // ============================================

    const releaseOperation = (): void => {
        operationLockRef.current = false;

        checkoutRef.current = null;
    };

    // ============================================
    // COMPLETE SUCCESSFUL RECHARGE
    // ============================================

    const completeRecharge = (): void => {
        if (!isCurrentUser()) {
            return;
        }

        savePendingRecharge(null);

        verificationInputRef.current = null;

        setErrorMessage(null);

        setStatus("success");

        setSuccessMessage(
            "Wallet recharged successfully",
        );

        onSuccess();
    };

    // ============================================
    // VERIFY CAPTURED PAYMENT
    // ============================================

    const verifyPayment = async (
        input: VerifyStudentWalletRechargeInput,
    ): Promise<void> => {
        if (!isCurrentUser()) {
            releaseOperation();

            return;
        }

        setStatus("verifying");

        setErrorMessage(null);

        try {
            const result =
                await studentWalletService.verifyRecharge(
                    input,
                );

            if (
                result.status !== "credited" ||
                result.rechargeId !== input.rechargeId ||
                result.razorpayPaymentId !==
                input.razorpayPaymentId
            ) {
                throw new Error(
                    "Invalid recharge verification response",
                );
            }

            completeRecharge();
        } catch {
            if (isCurrentUser()) {
                setStatus("processing");

                setErrorMessage(
                    "Payment verification is pending. Please retry verification without making another payment.",
                );
            }
        } finally {
            releaseOperation();
        }
    };

    // ============================================
    // START OR RESUME RECHARGE
    // ============================================

    const startRecharge = async (
        amount: number,
    ): Promise<void> => {
        if (
            operationLockRef.current ||
            !isCurrentUser()
        ) {
            return;
        }

        setErrorMessage(null);

        setSuccessMessage(null);

        // ============================================
        // VALIDATE RECHARGE AMOUNT
        // ============================================

        if (
            !Number.isSafeInteger(amount) ||
            amount <
            STUDENT_WALLET_RECHARGE_LIMITS.MIN_AMOUNT ||
            amount >
            STUDENT_WALLET_RECHARGE_LIMITS.MAX_AMOUNT
        ) {
            setStatus("error");

            setErrorMessage(
                "Invalid recharge amount",
            );

            return;
        }

        let attempt =
            pendingRechargeRef.current;

        // ============================================
        // PREVENT CHANGING AN UNRESOLVED REQUEST
        // ============================================

        if (
            attempt &&
            attempt.amount !== amount
        ) {
            setStatus("error");

            setErrorMessage(
                "You have an existing recharge request. Resume it or explicitly start a new request.",
            );

            return;
        }

        operationLockRef.current = true;

        try {
            // ============================================
            // CREATE OR REUSE IDEMPOTENCY REQUEST ID
            // ============================================

            if (!attempt) {
                attempt = {
                    requestId:
                        generateStudentWalletRechargeRequestId(),

                    amount,

                    paymentSubmitted: false,
                };

                savePendingRecharge(attempt);
            }

            // ============================================
            // RETRY PAYMENT VERIFICATION
            // ============================================

            if (
                attempt.paymentSubmitted &&
                verificationInputRef.current
            ) {
                await verifyPayment(
                    verificationInputRef.current,
                );

                return;
            }

            // ============================================
            // REQUEST RECHARGE ORDER
            // ============================================

            setStatus("creating_order");

            const order =
                await studentWalletService.createRechargeOrder({
                    amount: attempt.amount,

                    requestId: attempt.requestId,
                });

            if (!isCurrentUser()) {
                releaseOperation();

                return;
            }

            // ============================================
            // VALIDATE ORDER RESPONSE
            // ============================================

            if (
                order.requestId !== attempt.requestId ||
                order.amount !== attempt.amount ||
                order.currency !== "INR"
            ) {
                throw new Error(
                    "Recharge order details do not match the request",
                );
            }

            // ============================================
            // HANDLE ALREADY CREDITED RECHARGE
            // ============================================

            if (order.status === "credited") {
                completeRecharge();

                releaseOperation();

                return;
            }

            // ============================================
            // WAIT FOR RECOVERY AFTER PAYMENT
            // ============================================

            if (attempt.paymentSubmitted) {
                setStatus("processing");

                setErrorMessage(
                    "Your payment is being reconciled. Please check the wallet again shortly.",
                );

                releaseOperation();

                return;
            }

            // ============================================
            // LOAD RAZORPAY CHECKOUT SDK
            // ============================================

            await loadRazorpayCheckout();

            const Razorpay = window.Razorpay;

            if (!Razorpay) {
                throw new Error(
                    "Razorpay Checkout is unavailable",
                );
            }

            if (!isCurrentUser()) {
                releaseOperation();

                return;
            }

            // ============================================
            // CHECKOUT LIFECYCLE
            // ============================================

            let verificationStarted = false;

            let checkoutFinished = false;

            const finishCheckout = (): void => {
                if (checkoutFinished) {
                    return;
                }

                checkoutFinished = true;

                releaseOperation();
            };

            const checkout = new Razorpay({
                key: order.razorpayKeyId,

                amount: order.amount,

                currency: order.currency,

                name: "EDUCATE",

                description: "Student wallet recharge",

                order_id: order.razorpayOrderId,

                // ============================================
                // PAYMENT SUCCESS CALLBACK
                // ============================================

                handler: (response) => {
                    if (
                        checkoutFinished ||
                        verificationStarted ||
                        !isCurrentUser()
                    ) {
                        return;
                    }

                    verificationStarted = true;

                    // Preserve the request even if verification
                    // is interrupted or the page reloads.

                    savePendingRecharge({
                        requestId: order.requestId,

                        amount: order.amount,

                        paymentSubmitted: true,
                    });

                    const verificationInput: VerifyStudentWalletRechargeInput =
                    {
                        rechargeId: order.rechargeId,

                        razorpayOrderId:
                            response.razorpay_order_id,

                        razorpayPaymentId:
                            response.razorpay_payment_id,

                        razorpaySignature:
                            response.razorpay_signature,
                    };

                    verificationInputRef.current =
                        verificationInput;

                    void verifyPayment(
                        verificationInput,
                    ).finally(() => {
                        checkoutFinished = true;
                    });
                },

                // ============================================
                // CHECKOUT DISMISS CALLBACK
                // ============================================

                modal: {
                    ondismiss: () => {
                        if (
                            checkoutFinished ||
                            verificationStarted
                        ) {
                            return;
                        }

                        finishCheckout();

                        if (isCurrentUser()) {
                            setStatus("idle");

                            setErrorMessage(
                                "Checkout closed. You can resume the same recharge request.",
                            );
                        }
                    },
                },

                theme: {
                    color: "#16a34a",
                },
            });

            // ============================================
            // HANDLE FAILED PAYMENT ATTEMPT
            // ============================================

            checkout.on(
                "payment.failed",

                () => {
                    if (
                        checkoutFinished ||
                        verificationStarted ||
                        !isCurrentUser()
                    ) {
                        return;
                    }

                    setErrorMessage(
                        "Payment attempt failed. You may retry within Razorpay Checkout.",
                    );

                    // Keep the operation locked until
                    // checkout is dismissed or verified.
                },
            );

            checkoutRef.current = checkout;

            setStatus("checkout_open");

            checkout.open();
        } catch (error: unknown) {
            releaseOperation();

            if (isCurrentUser()) {
                setStatus(
                    pendingRechargeRef.current
                        ?.paymentSubmitted
                        ? "processing"
                        : "error",
                );

                setErrorMessage(
                    getApiErrorMessage(error),
                );
            }
        }
    };

    // ============================================
    // RESUME EXISTING RECHARGE
    // ============================================

    const retryPendingRecharge =
        async (): Promise<void> => {
            const pending =
                pendingRechargeRef.current;

            if (!pending) {
                return;
            }

            await startRecharge(
                pending.amount,
            );
        };

    // ============================================
    // EXPLICITLY DISCARD UNPAID CHECKOUT
    // ============================================

    const resetPendingRecharge =
        (): boolean => {
            if (
                operationLockRef.current ||
                !isCurrentUser()
            ) {
                return false;
            }

            // Do not discard a request after a
            // successful payment callback.

            if (
                pendingRechargeRef.current
                    ?.paymentSubmitted
            ) {
                return false;
            }

            savePendingRecharge(null);

            verificationInputRef.current = null;

            setStatus("idle");

            setErrorMessage(null);

            setSuccessMessage(null);

            return true;
        };

    // ============================================
    // DERIVE RECHARGE OPERATION STATE
    // ============================================

    const isBusy =
        status === "creating_order" ||
        status === "checkout_open" ||
        status === "verifying";

    return {
        status,

        isBusy,

        errorMessage,

        successMessage,

        pendingAmount:
            pendingRecharge?.amount ?? null,

        hasPendingRecharge:
            pendingRecharge !== null,

        isPaymentSubmitted:
            pendingRecharge?.paymentSubmitted ??
            false,

        startRecharge,

        retryPendingRecharge,

        resetPendingRecharge,
    };
}