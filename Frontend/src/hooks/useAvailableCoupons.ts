import {
    useEffect,
    useState,
    useCallback,
} from "react";

import { couponService } from "../services/coupon.service";

import type {
    AvailableCoupon,
} from "../types/coupon";

import {
    getApiErrorMessage,
} from "../utils/apiError";

interface UseAvailableCouponsOptions {
    courseId?: string;
    userId?: string;
    enabled: boolean;
}

interface AvailableCouponsState {
    requestKey: string;
    coupons: AvailableCoupon[];
    isLoading: boolean;
    errorMessage: string;
}

export function useAvailableCoupons({
    courseId,
    userId,
    enabled,
}: UseAvailableCouponsOptions) {

    // ============================================
    // REQUEST CONTEXT
    // ============================================

    const canFetch = Boolean(
        enabled && courseId && userId,
    );

    const [refreshVersion, setRefreshVersion] =
        useState(0);

    const requestKey = JSON.stringify([
        courseId,
        userId,
        canFetch,
        refreshVersion,
    ]);

    // ============================================
    // STATE
    // ============================================

    const [state, setState] =
        useState<AvailableCouponsState>({
            requestKey: "",
            coupons: [],
            isLoading: false,
            errorMessage: "",
        });

    // ============================================
    // FETCH AVAILABLE COUPONS
    // ============================================

    useEffect(() => {
        if (!canFetch || !courseId) {
            return;
        }

        const controller = new AbortController();

        const fetchCoupons = async (): Promise<void> => {
            try {
                const coupons =
                    await couponService.getAvailable(
                        courseId,
                        controller.signal,
                    );

                if (controller.signal.aborted) {
                    return;
                }

                setState({
                    requestKey,
                    coupons,
                    isLoading: false,
                    errorMessage: "",
                });
            } catch (error) {
                if (controller.signal.aborted) {
                    return;
                }

                setState({
                    requestKey,
                    coupons: [],
                    isLoading: false,
                    errorMessage:
                        getApiErrorMessage(error) ||
                        "Unable to load available coupons",
                });
            }
        };

        void fetchCoupons();

        return () => {
            controller.abort();
        };
    }, [
        canFetch,
        courseId,
        requestKey,
    ]);

    // ============================================
    // REFRESH
    // ============================================

    const refresh = useCallback((): void => {
        setRefreshVersion(
            (current) => current + 1,
        );
    }, []);

    // ============================================
    // CURRENT REQUEST STATE
    // ============================================

    const isCurrentRequest =
        state.requestKey === requestKey;

    const coupons =
        canFetch && isCurrentRequest
            ? state.coupons
            : [];

    const isLoading =
        canFetch &&
        (!isCurrentRequest || state.isLoading);

    const errorMessage =
        canFetch && isCurrentRequest
            ? state.errorMessage
            : "";

    // ============================================
    // RETURN
    // ============================================

    return {
        coupons,
        isLoading,
        errorMessage,
        refresh,
    };
}