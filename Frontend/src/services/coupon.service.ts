import { apiClient } from "./apiClient";

import { API_ROUTES } from "../constants/apiRoutes";

import type {
    CouponRecord,
    CreateCouponInput,
    UpdateCouponInput,
    UpdateCouponStatusInput,
    CouponListQuery,
    PaginatedCouponsResult,
    CouponRedemptionListQuery,
    PaginatedCouponRedemptionsResult,
    ValidateCouponInput,
    CouponValidationResult,
    AvailableCoupon,
    CouponApiResponse,
} from "../types/coupon";

export const couponService = {

    // ============================================
    // CREATE COUPON
    // ============================================

    create: async (
        input: CreateCouponInput,
    ): Promise<CouponRecord> => {

        const response = await apiClient.post<
            CouponApiResponse<CouponRecord>
        >(
            API_ROUTES.coupons.create,
            input,
        );

        return response.data.data;
    },

    // ============================================
    // GET ALL COUPONS
    // ============================================

    getAll: async (
        query: CouponListQuery,
        signal?: AbortSignal,
    ): Promise<PaginatedCouponsResult> => {

        const response = await apiClient.get<
            CouponApiResponse<PaginatedCouponsResult>
        >(
            API_ROUTES.coupons.getAll,
            {
                params: query,
                signal,
            },
        );

        return response.data.data;
    },

    // ============================================
    // GET COUPON DETAILS
    // ============================================

    getById: async (
        couponId: string,
        signal?: AbortSignal,
    ): Promise<CouponRecord> => {

        const response = await apiClient.get<
            CouponApiResponse<CouponRecord>
        >(
            API_ROUTES.coupons.getById(couponId),
            {
                signal,
            },
        );

        return response.data.data;
    },

    // ============================================
    // UPDATE COUPON
    // ============================================

    update: async (
        couponId: string,
        input: UpdateCouponInput,
    ): Promise<CouponRecord> => {

        const response = await apiClient.patch<
            CouponApiResponse<CouponRecord>
        >(
            API_ROUTES.coupons.update(couponId),
            input,
        );

        return response.data.data;
    },

    // ============================================
    // UPDATE COUPON STATUS
    // ============================================

    updateStatus: async (
        couponId: string,
        input: UpdateCouponStatusInput,
    ): Promise<CouponRecord> => {

        const response = await apiClient.patch<
            CouponApiResponse<CouponRecord>
        >(
            API_ROUTES.coupons.updateStatus(couponId),
            input,
        );

        return response.data.data;
    },

    // ============================================
    // GET COUPON REDEMPTIONS
    // ============================================

    getRedemptions: async (
        couponId: string,
        query: CouponRedemptionListQuery,
        signal?: AbortSignal,
    ): Promise<PaginatedCouponRedemptionsResult> => {

        const response = await apiClient.get<
            CouponApiResponse<
                PaginatedCouponRedemptionsResult
            >
        >(
            API_ROUTES.coupons.getRedemptions(couponId),
            {
                params: query,
                signal,
            },
        );

        return response.data.data;
    },

    // ============================================
    // VALIDATE COUPON
    // ============================================

    validate: async (
        input: ValidateCouponInput,
        signal?: AbortSignal,
    ): Promise<CouponValidationResult> => {

        const response = await apiClient.post<
            CouponApiResponse<CouponValidationResult>
        >(
            API_ROUTES.coupons.validate,
            input,
            {
                signal,
            },
        );

        return response.data.data;
    },

    // ============================================
    // GET AVAILABLE COUPONS
    // ============================================

    getAvailable: async (
        courseId: string,
        signal?: AbortSignal,
    ): Promise<AvailableCoupon[]> => {

        const response = await apiClient.get<
            CouponApiResponse<AvailableCoupon[]>
        >(
            API_ROUTES.coupons.getAvailable(courseId),
            {
                signal,
            },
        );

        return response.data.data;
    },
};