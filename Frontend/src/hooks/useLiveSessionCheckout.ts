import { useEffect, useRef, useState } from "react";

import axios from "axios";

import { liveSessionService } from "../services/liveSession.service";

import { loadRazorpayCheckout } from "../utils/razorpay";

import { getApiErrorMessage } from "../utils/apiError";

import type {
    LiveSessionReservation,
    LiveSessionCheckoutOrder,
    VerifyLiveSessionPaymentRequest,
    VerifyLiveSessionPaymentResult,
} from "../types/learnerLiveSession";

interface PendingVerification {
    bookingId: string;

    liveSessionId: string;

    expectedOrderId: string;

    payment: VerifyLiveSessionPaymentRequest;
}

type CheckoutStage =
    | "idle"
    | "creating_order"
    | "checkout_open"
    | "verifying";

// ============================================
// RESERVATION EXPIRATION
// ============================================

function isReservationExpired(expiresAt: string): boolean {
    const expiry = new Date(expiresAt).getTime();

    return !Number.isFinite(expiry) || expiry <= Date.now();
}

// ============================================
// ERROR MESSAGE
// ============================================

function resolveErrorMessage(error: unknown): string {
    if (axios.isAxiosError(error)) {
        return getApiErrorMessage(error);
    }

    return error instanceof Error
        ? error.message
        : "Unable to complete live session checkout.";
}

// ============================================
// VALIDATE CHECKOUT ORDER
// ============================================

function validateCheckoutOrder(
    order: LiveSessionCheckoutOrder,
    reservation: LiveSessionReservation,
): void {
    if (
        order.bookingId !== reservation.bookingId ||
        order.liveSessionId !== reservation.liveSessionId ||
        order.reservationAttemptId !== reservation.reservationAttemptId
    ) {
        throw new Error(
            "Checkout order does not match the current reservation.",
        );
    }

    if (
        !Number.isSafeInteger(order.amount) ||
        order.amount < 100 ||
        order.amount !== reservation.amount ||
        order.currency !== reservation.currency ||
        order.currency !== "INR"
    ) {
        throw new Error(
            "Checkout pricing does not match the reservation.",
        );
    }

    if (
        !order.razorpayOrderId ||
        !order.razorpayKeyId ||
        !order.paymentId ||
        !order.checkoutIntentId
    ) {
        throw new Error(
            "Incomplete payment order received from the server.",
        );
    }

    if (
        isReservationExpired(order.reservationExpiresAt) ||
        isReservationExpired(reservation.reservationExpiresAt)
    ) {
        throw new Error(
            "Your reservation expired before checkout could start.",
        );
    }
}

// ============================================
// LIVE SESSION CHECKOUT HOOK
// ============================================

export function useLiveSessionCheckout() {
    const [stage, setStage] =
        useState<CheckoutStage>("idle");

    const [error, setError] =
        useState<string | null>(null);

    const [pendingVerification, setPendingVerification] =
        useState<PendingVerification | null>(null);

    const [result, setResult] =
        useState<VerifyLiveSessionPaymentResult | null>(null);

    const [orderAttemptId, setOrderAttemptId] =
        useState<string | null>(null);

    const checkoutLockRef = useRef(false);

    const mountedRef = useRef(true);

    const checkoutInstanceRef =
        useRef<RazorpayCheckoutInstance | null>(null);

    const isCheckingOut = stage !== "idle";

    const hasPendingVerification =
        pendingVerification !== null;

    // ============================================
    // CHECKOUT CLEANUP
    // ============================================

    useEffect(() => {
        mountedRef.current = true;

        return () => {
            mountedRef.current = false;

            checkoutInstanceRef.current?.close();

            checkoutInstanceRef.current = null;
        };
    }, []);

    // ============================================
    // WARN BEFORE INTERRUPTING PAYMENT
    // ============================================

    useEffect(() => {
        if (!isCheckingOut && !hasPendingVerification) {
            return;
        }

        const handleBeforeUnload = (event: BeforeUnloadEvent) => {
            event.preventDefault();

            event.returnValue = "";
        };

        window.addEventListener(
            "beforeunload",
            handleBeforeUnload,
        );

        return () => {
            window.removeEventListener(
                "beforeunload",
                handleBeforeUnload,
            );
        };
    }, [isCheckingOut, hasPendingVerification]);

    // ============================================
    // VERIFY PAYMENT
    // ============================================

    const verifyPayment = async (
        verification: PendingVerification,
    ): Promise<void> => {
        setStage("verifying");

        setError(null);

        try {
            if (
                verification.payment.razorpayOrderId !==
                verification.expectedOrderId
            ) {
                throw new Error(
                    "Payment order identity does not match. Please contact support.",
                );
            }

            const verificationResult =
                await liveSessionService.verifyPayment(
                    verification.bookingId,

                    verification.payment,
                );

            if (
                verificationResult.bookingId !==
                verification.bookingId ||
                verificationResult.liveSessionId !==
                verification.liveSessionId
            ) {
                throw new Error(
                    "Unexpected payment verification response.",
                );
            }

            setResult(verificationResult);

            setPendingVerification(null);

            setError(null);
        } catch (error: unknown) {
            // Retain the existing payment information.
            // Do not open another checkout.

            setError(
                `${resolveErrorMessage(error)} Retry verification without making another payment.`,
            );
        }
    };

    // ============================================
    // START CHECKOUT
    // ============================================

    const startCheckout = async (
        reservation: LiveSessionReservation,

        sessionTitle: string,
    ): Promise<void> => {
        if (
            checkoutLockRef.current ||
            pendingVerification ||
            result
        ) {
            return;
        }

        if (
            isReservationExpired(
                reservation.reservationExpiresAt,
            )
        ) {
            setError("Your reservation has expired.");

            return;
        }

        checkoutLockRef.current = true;

        setStage("creating_order");

        setError(null);

        try {
            // ========================================
            // LOAD EXISTING RAZORPAY SDK
            // ========================================

            await loadRazorpayCheckout();

            if (!mountedRef.current) {
                return;
            }

            const Razorpay = window.Razorpay;

            if (!Razorpay) {
                throw new Error(
                    "Razorpay Checkout is unavailable.",
                );
            }

            // ========================================
            // CREATE OR REUSE PAYMENT ORDER
            // ========================================

            if (
                isReservationExpired(
                    reservation.reservationExpiresAt,
                )
            ) {
                throw new Error(
                    "Your reservation has expired.",
                );
            }

            const order =
                await liveSessionService.createCheckoutOrder(
                    reservation.bookingId,

                    {
                        reservationAttemptId:
                            reservation.reservationAttemptId,
                    },
                );

            if (!mountedRef.current) {
                return;
            }

            setOrderAttemptId(
                reservation.reservationAttemptId,
            );

            validateCheckoutOrder(order, reservation);

            // ========================================
            // OPEN RAZORPAY CHECKOUT
            // ========================================

            setStage("checkout_open");

            const paymentResponse =
                await new Promise<RazorpayCheckoutResponse | null>(
                    (resolve, reject) => {
                        let settled = false;

                        const finish = (
                            response: RazorpayCheckoutResponse | null,
                        ): void => {
                            if (settled) {
                                return;
                            }

                            settled = true;

                            resolve(response);
                        };

                        try {
                            const checkout = new Razorpay({
                                key: order.razorpayKeyId,

                                amount: order.amount,

                                currency: order.currency,

                                name: "EDUCATE",

                                description: `Live session: ${sessionTitle}`,

                                order_id: order.razorpayOrderId,

                                handler: (response) => {
                                    finish(response);
                                },

                                modal: {
                                    ondismiss: () => {
                                        finish(null);
                                    },
                                },

                                theme: {
                                    color: "#4f46e5",
                                },
                            });

                            checkoutInstanceRef.current = checkout;

                            checkout.on(
                                "payment.failed",
                                (response) => {
                                    if (settled) {
                                        return;
                                    }

                                    setError(
                                        response.error.description ||
                                        response.error.reason ||
                                        "Payment failed. Please try again.",
                                    );

                                    // Keep checkout locked while the
                                    // Razorpay modal remains open.
                                },
                            );

                            checkout.open();
                        } catch (error: unknown) {
                            if (!settled) {
                                settled = true;

                                reject(error);
                            }
                        }
                    },
                );

            checkoutInstanceRef.current = null;

            // ========================================
            // HANDLE DISMISSED CHECKOUT
            // ========================================

            if (!paymentResponse) {
                return;
            }

            // ========================================
            // SAVE VERIFICATION DETAILS
            // ========================================

            const verification: PendingVerification = {
                bookingId: reservation.bookingId,

                liveSessionId: reservation.liveSessionId,

                expectedOrderId: order.razorpayOrderId,

                payment: {
                    razorpayOrderId:
                        paymentResponse.razorpay_order_id,

                    razorpayPaymentId:
                        paymentResponse.razorpay_payment_id,

                    razorpaySignature:
                        paymentResponse.razorpay_signature,
                },
            };

            setPendingVerification(verification);

            // ========================================
            // BACKEND PAYMENT VERIFICATION
            // ========================================

            await verifyPayment(verification);
        } catch (error: unknown) {
            setError(resolveErrorMessage(error));
        } finally {
            checkoutInstanceRef.current = null;

            checkoutLockRef.current = false;

            setStage("idle");
        }
    };

    // ============================================
    // RETRY EXISTING PAYMENT VERIFICATION
    // ============================================

    const retryVerification = async (): Promise<void> => {
        if (
            checkoutLockRef.current ||
            !pendingVerification ||
            result
        ) {
            return;
        }

        checkoutLockRef.current = true;

        try {
            await verifyPayment(pendingVerification);
        } finally {
            checkoutLockRef.current = false;

            setStage("idle");
        }
    };

    const clearError = (): void => {
        setError(null);
    };

    return {
        stage,

        error,

        result,

        orderAttemptId,

        isCheckingOut,

        hasPendingVerification,

        startCheckout,

        retryVerification,

        clearError,
    };
}