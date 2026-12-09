import {
    useCallback,
    useEffect,
    useState,
} from "react";

import { couponService } from "../services/coupon.service";

import { getApiErrorMessage } from "../utils/apiError";

import type {
    CouponRedemptionRecord,
    CouponRedemptionStatus,
    CouponRedemptionListQuery,
    CouponPagination,
} from "../types/coupon";

const DEFAULT_PAGE_SIZE = 10;

const INITIAL_PAGINATION: CouponPagination = {
    page: 1,
    limit: DEFAULT_PAGE_SIZE,
    total: 0,
    totalPages: 0,
};

export type CouponRedemptionFilter =
    | "all"
    | CouponRedemptionStatus;

export function useCouponRedemptions(
    couponId: string,
) {
    // ============================================
    // REDEMPTION STATE
    // ============================================

    const [redemptions, setRedemptions] =
        useState<CouponRedemptionRecord[]>([]);

    const [pagination, setPagination] =
        useState<CouponPagination>(
            INITIAL_PAGINATION,
        );

    const [isLoading, setIsLoading] =
        useState(true);

    const [errorMessage, setErrorMessage] =
        useState("");

    // ============================================
    // FILTER STATE
    // ============================================

    const [statusFilter, setStatusFilter] =
        useState<CouponRedemptionFilter>("all");

    const [page, setPage] = useState(1);

    const [refreshKey, setRefreshKey] =
        useState(0);

    // ============================================
    // FETCH REDEMPTIONS
    // ============================================

    useEffect(() => {
        const controller = new AbortController();

        const fetchRedemptions =
            async (): Promise<void> => {
                setIsLoading(true);

                setErrorMessage("");

                try {
                    const query: CouponRedemptionListQuery = {
                        page,
                        limit: DEFAULT_PAGE_SIZE,
                    };

                    if (statusFilter !== "all") {
                        query.status = statusFilter;
                    }

                    const result =
                        await couponService.getRedemptions(
                            couponId,
                            query,
                            controller.signal,
                        );

                    if (controller.signal.aborted) {
                        return;
                    }

                    const lastPage = Math.max(
                        1,
                        result.pagination.totalPages,
                    );

                    if (page > lastPage) {
                        setPage(lastPage);
                        return;
                    }

                    setRedemptions(result.redemptions);

                    setPagination(result.pagination);
                } catch (error) {
                    if (controller.signal.aborted) {
                        return;
                    }

                    setErrorMessage(
                        getApiErrorMessage(error) ||
                        "Unable to load redemption history",
                    );
                } finally {
                    if (!controller.signal.aborted) {
                        setIsLoading(false);
                    }
                }
            };

        void fetchRedemptions();

        return () => {
            controller.abort();
        };
    }, [
        couponId,
        page,
        statusFilter,
        refreshKey,
    ]);

    // ============================================
    // REFRESH
    // ============================================

    const refresh = useCallback((): void => {
        setRefreshKey(
            (current) => current + 1,
        );
    }, []);

    // ============================================
    // CHANGE STATUS FILTER
    // ============================================

    const changeStatusFilter = (
        value: CouponRedemptionFilter,
    ): void => {
        setStatusFilter(value);

        setPage(1);
    };

    // ============================================
    // CHANGE PAGE
    // ============================================

    const changePage = (
        nextPage: number,
    ): void => {
        if (
            !Number.isInteger(nextPage) ||
            nextPage < 1 ||
            nextPage >
            Math.max(1, pagination.totalPages)
        ) {
            return;
        }

        setPage(nextPage);
    };

    // ============================================
    // RETURN STATE AND ACTIONS
    // ============================================

    return {
        redemptions,
        pagination,

        isLoading,
        errorMessage,

        statusFilter,
        changeStatusFilter,

        changePage,
        refresh,
    };
}