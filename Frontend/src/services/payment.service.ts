import { apiClient } from "./apiClient";

import { API_ROUTES } from "../constants/apiRoutes";

import type {
    CreatePaymentOrderInput,
    CreatePaymentOrderResponse,
    CreatePaymentOrderResult,
    VerifyPaymentInput,
    VerifyPaymentResponse,
    VerifyPaymentResult,
} from "../types/payment";

export const paymentService = {
    // ============================================
    // CREATE PAYMENT ORDER
    // ============================================

    createOrder: async (
        courseId: string,
        couponCode?: string,
    ): Promise<CreatePaymentOrderResult> => {
        const input: CreatePaymentOrderInput = {};

        const normalizedCouponCode =
            couponCode?.trim().toUpperCase();

        if (normalizedCouponCode) {
            input.couponCode = normalizedCouponCode;
        }

        const response =
            await apiClient.post<CreatePaymentOrderResponse>(
                API_ROUTES.payments.createOrder(courseId),
                input,
            );

        if (!response.data.data) {
            throw new Error(
                "Payment order response is empty",
            );
        }

        return response.data.data;
    },

    // ============================================
    // VERIFY PAYMENT
    // ============================================

    verifyPayment: async (
        input: VerifyPaymentInput,
    ): Promise<VerifyPaymentResult> => {
        const response =
            await apiClient.post<VerifyPaymentResponse>(
                API_ROUTES.payments.verify,
                input,
            );

        if (!response.data.data) {
            throw new Error(
                "Payment verification response is empty",
            );
        }

        return response.data.data;
    },
};