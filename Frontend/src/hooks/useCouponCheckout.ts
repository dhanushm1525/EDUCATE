import {
    useCallback,
    useEffect,
    useRef,
    useState,
} from "react";

import { couponService } from "../services/coupon.service";

import { getApiErrorMessage } from "../utils/apiError";

import type {
    CouponValidationResult,
} from "../types/coupon";

// ============================================
// CONSTANTS
// ============================================

const COUPON_CODE_PATTERN =
    /^[A-Z0-9_-]{3,30}$/;

// ============================================
// HOOK OPTIONS
// ============================================

interface UseCouponCheckoutOptions {
    courseId?: string;

    userId?: string;

    enabled: boolean;

    disabled: boolean;

    originalAmount: number;
}

// ============================================
// COUPON STATE
// ============================================

interface CouponCheckoutState {
    contextKey: string;

    couponCode: string;

    appliedCoupon: CouponValidationResult | null;

    isApplying: boolean;

    errorMessage: string;
}

function createInitialState(
    contextKey: string,
): CouponCheckoutState {
    return {
        contextKey,
        couponCode: "",
        appliedCoupon: null,
        isApplying: false,
        errorMessage: "",
    };
}

// ============================================
// COUPON CHECKOUT HOOK
// ============================================

export function useCouponCheckout({
    courseId,
    userId,
    enabled,
    disabled,
    originalAmount,
}: UseCouponCheckoutOptions) {
    // ============================================
    // CHECKOUT CONTEXT
    // ============================================

    const contextKey = JSON.stringify([
        courseId,
        userId,
        enabled,
        originalAmount,
    ]);

    const [state, setState] =
        useState<CouponCheckoutState>(() =>
            createInitialState(contextKey),
        );

    const requestRef =
        useRef<AbortController | null>(null);

    // Prevent displaying coupon state belonging
    // to another learner, course or price.

    const currentState =
        state.contextKey === contextKey
            ? state
            : createInitialState(contextKey);

    if (state.contextKey !== contextKey) {
        setState(currentState);
    }

    // ============================================
    // REQUEST CLEANUP
    // ============================================

    useEffect(() => {
        return () => {
            requestRef.current?.abort();

            requestRef.current = null;
        };
    }, [contextKey]);

    // ============================================
    // CHANGE COUPON CODE
    // ============================================

    const changeCouponCode = (
        value: string,
    ): void => {
        if (
            !enabled ||
            disabled ||
            currentState.isApplying ||
            currentState.appliedCoupon
        ) {
            return;
        }

        setState({
            ...currentState,

            couponCode: value
                .toUpperCase()
                .slice(0, 30),

            errorMessage: "",
        });
    };

    // ============================================
    // APPLY COUPON
    // ============================================

    const applyCoupon =
        async (): Promise<boolean> => {
            if (
                !enabled ||
                disabled ||
                !courseId ||
                !userId ||
                currentState.appliedCoupon ||
                currentState.isApplying ||
                requestRef.current
            ) {
                return false;
            }

            const normalizedCode =
                currentState.couponCode
                    .trim()
                    .toUpperCase();

            // ==========================================
            // CLIENT-SIDE INPUT VALIDATION
            // ==========================================

            if (!normalizedCode) {
                setState({
                    ...currentState,
                    errorMessage:
                        "Please enter a coupon code.",
                });

                return false;
            }

            if (
                !COUPON_CODE_PATTERN.test(
                    normalizedCode,
                )
            ) {
                setState({
                    ...currentState,
                    errorMessage:
                        "Coupon code must contain 3 to 30 letters, numbers, underscores or hyphens.",
                });

                return false;
            }

            // ==========================================
            // REQUEST LOCK
            // ==========================================

            const controller =
                new AbortController();

            requestRef.current = controller;

            setState({
                ...currentState,
                couponCode: normalizedCode,
                isApplying: true,
                errorMessage: "",
            });

            try {
                // ========================================
                // BACKEND COUPON VALIDATION
                // ========================================

                const result =
                    await couponService.validate(
                        {
                            courseId,
                            couponCode: normalizedCode,
                        },
                        controller.signal,
                    );

                if (
                    controller.signal.aborted ||
                    requestRef.current !== controller
                ) {
                    return false;
                }

                // ========================================
                // RESPONSE CONSISTENCY CHECK
                // ========================================

                if (
                    result.courseId !== courseId ||
                    result.couponCode !== normalizedCode ||
                    result.currency !== "INR" ||
                    result.originalAmount !== originalAmount ||
                    !Number.isSafeInteger(
                        result.originalAmount,
                    ) ||
                    !Number.isSafeInteger(
                        result.discountAmount,
                    ) ||
                    !Number.isSafeInteger(
                        result.finalAmount,
                    ) ||
                    result.discountAmount < 0 ||
                    result.finalAmount < 100 ||
                    result.originalAmount -
                    result.discountAmount !==
                    result.finalAmount
                ) {
                    throw new Error(
                        "Course pricing or coupon details have changed. Please refresh the course and try again.",
                    );
                }

                // ========================================
                // STORE VALIDATED COUPON
                // ========================================

                setState({
                    contextKey,

                    couponCode: result.couponCode,

                    appliedCoupon: result,

                    isApplying: false,

                    errorMessage: "",
                });

                return true;
            } catch (error) {
                if (
                    controller.signal.aborted ||
                    requestRef.current !== controller
                ) {
                    return false;
                }

                setState({
                    contextKey,

                    couponCode: normalizedCode,

                    appliedCoupon: null,

                    isApplying: false,

                    errorMessage:
                        getApiErrorMessage(error) ||
                        "Unable to apply coupon.",
                });

                return false;
            } finally {
                if (
                    requestRef.current === controller
                ) {
                    requestRef.current = null;
                }
            }
        };

    // ============================================
    // RESET COUPON
    // ============================================

    const resetCoupon = useCallback((): void => {
        requestRef.current?.abort();

        requestRef.current = null;

        setState(
            createInitialState(contextKey),
        );
    }, [contextKey]);

    // ============================================
    // REMOVE COUPON
    // ============================================

    const removeCoupon = (): void => {
        if (disabled) {
            return;
        }

        resetCoupon();
    };

    // ============================================
    // RETURN STATE AND ACTIONS
    // ============================================

    return {
        couponCode:
            currentState.couponCode,

        appliedCoupon:
            currentState.appliedCoupon,

        isApplying:
            currentState.isApplying,

        errorMessage:
            currentState.errorMessage,

        changeCouponCode,

        applyCoupon,

        removeCoupon,

        resetCoupon,
    };
}