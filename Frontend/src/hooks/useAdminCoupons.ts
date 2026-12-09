import {
    useCallback,
    useEffect,
    useRef,
    useState,
} from "react";

import { couponService } from "../services/coupon.service";

import { useToastStore } from "../store/toastStore";

import { getApiErrorMessage } from "../utils/apiError";

import type {
    CouponRecord,
    CouponPagination,
    CouponListQuery,
    CouponDiscountType,
    CreateCouponInput,
    UpdateCouponInput,
} from "../types/coupon";

const DEFAULT_PAGE_SIZE = 10;

const SEARCH_DELAY = 350;

const INITIAL_PAGINATION: CouponPagination = {
    page: 1,
    limit: DEFAULT_PAGE_SIZE,
    total: 0,
    totalPages: 0,
};

export type CouponActiveFilter =
    | "all"
    | "active"
    | "inactive";

export type CouponDiscountFilter =
    | "all"
    | CouponDiscountType;

export function useAdminCoupons() {

    // ============================================
    // COUPON STATE
    // ============================================

    const [coupons, setCoupons] =
        useState<CouponRecord[]>([]);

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

    const [search, setSearch] = useState("");

    const [debouncedSearch, setDebouncedSearch] =
        useState("");

    const [activeFilter, setActiveFilter] =
        useState<CouponActiveFilter>("all");

    const [discountFilter, setDiscountFilter] =
        useState<CouponDiscountFilter>("all");

    const [page, setPage] = useState(1);

    const [refreshKey, setRefreshKey] =
        useState(0);

    // ============================================
    // MUTATION STATE
    // ============================================

    const [isSaving, setIsSaving] =
        useState(false);

    const [
        updatingStatusId,
        setUpdatingStatusId,
    ] = useState<string | null>(null);

    const mutationLockRef = useRef(false);

    const addToast = useToastStore(
        (state) => state.addToast,
    );

    // ============================================
    // DEBOUNCE SEARCH
    // ============================================

    useEffect(() => {

        const timeout = window.setTimeout(() => {

            setDebouncedSearch(search.trim());

            setPage(1);

        }, SEARCH_DELAY);

        return () => {
            window.clearTimeout(timeout);
        };

    }, [search]);

    // ============================================
    // FETCH COUPONS
    // ============================================

    useEffect(() => {

        const controller = new AbortController();

        const fetchCoupons = async (): Promise<void> => {

            try {

                setIsLoading(true);

                setErrorMessage("");

                const query: CouponListQuery = {
                    page,
                    limit: DEFAULT_PAGE_SIZE,
                };

                if (debouncedSearch) {
                    query.search = debouncedSearch;
                }

                if (activeFilter !== "all") {
                    query.isActive =
                        activeFilter === "active";
                }

                if (discountFilter !== "all") {
                    query.discountType =
                        discountFilter;
                }

                const result =
                    await couponService.getAll(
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

                setCoupons(result.coupons);

                setPagination(result.pagination);

            } catch (error) {

                if (controller.signal.aborted) {
                    return;
                }

                setErrorMessage(
                    getApiErrorMessage(error),
                );

            } finally {

                if (!controller.signal.aborted) {
                    setIsLoading(false);
                }
            }
        };

        void fetchCoupons();

        return () => {
            controller.abort();
        };

    }, [
        page,
        debouncedSearch,
        activeFilter,
        discountFilter,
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
    // CHANGE PAGE
    // ============================================

    const changePage = (
        nextPage: number,
    ): void => {

        if (
            !Number.isInteger(nextPage) ||
            nextPage < 1 ||
            nextPage > Math.max(
                1,
                pagination.totalPages,
            )
        ) {
            return;
        }

        setPage(nextPage);
    };

    // ============================================
    // CHANGE FILTERS
    // ============================================

    const changeActiveFilter = (
        value: CouponActiveFilter,
    ): void => {

        setActiveFilter(value);

        setPage(1);
    };

    const changeDiscountFilter = (
        value: CouponDiscountFilter,
    ): void => {

        setDiscountFilter(value);

        setPage(1);
    };

    const resetFilters = (): void => {

        setSearch("");

        setDebouncedSearch("");

        setActiveFilter("all");

        setDiscountFilter("all");

        setPage(1);
    };

    // ============================================
    // CREATE COUPON
    // ============================================

    const createCoupon = async (
        input: CreateCouponInput,
    ): Promise<boolean> => {

        if (mutationLockRef.current) {
            return false;
        }

        mutationLockRef.current = true;

        setIsSaving(true);

        try {

            await couponService.create(input);

            addToast(
                "Coupon created successfully",
                "success",
            );

            resetFilters();

            refresh();

            return true;

        } catch (error) {

            addToast(
                getApiErrorMessage(error),
                "error",
            );

            return false;

        } finally {

            mutationLockRef.current = false;

            setIsSaving(false);
        }
    };

    // ============================================
    // UPDATE COUPON
    // ============================================

    const updateCoupon = async (
        couponId: string,
        input: UpdateCouponInput,
    ): Promise<boolean> => {

        if (mutationLockRef.current) {
            return false;
        }

        mutationLockRef.current = true;

        setIsSaving(true);

        try {

            await couponService.update(
                couponId,
                input,
            );

            addToast(
                "Coupon updated successfully",
                "success",
            );

            refresh();

            return true;

        } catch (error) {

            addToast(
                getApiErrorMessage(error),
                "error",
            );

            return false;

        } finally {

            mutationLockRef.current = false;

            setIsSaving(false);
        }
    };

    // ============================================
    // UPDATE COUPON STATUS
    // ============================================

    const updateCouponStatus = async (
        couponId: string,
        isActive: boolean,
    ): Promise<boolean> => {

        if (mutationLockRef.current) {
            return false;
        }

        mutationLockRef.current = true;

        setUpdatingStatusId(couponId);

        try {

            await couponService.updateStatus(
                couponId,
                { isActive },
            );

            addToast(
                isActive
                    ? "Coupon activated successfully"
                    : "Coupon deactivated successfully",
                "success",
            );

            refresh();

            return true;

        } catch (error) {

            addToast(
                getApiErrorMessage(error),
                "error",
            );

            return false;

        } finally {

            mutationLockRef.current = false;

            setUpdatingStatusId(null);
        }
    };

    // ============================================
    // RETURN HOOK STATE AND ACTIONS
    // ============================================

    return {
        coupons,
        pagination,

        isLoading,
        errorMessage,

        search,
        setSearch,

        activeFilter,
        changeActiveFilter,

        discountFilter,
        changeDiscountFilter,

        resetFilters,

        isSaving,
        updatingStatusId,

        isProcessing:
            isSaving ||
            updatingStatusId !== null,

        refresh,
        changePage,

        createCoupon,
        updateCoupon,
        updateCouponStatus,
    };
}