import { apiClient } from "./apiClient";

import { API_ROUTES } from "../constants/apiRoutes";

import type {
  CreatePaymentOrderInput,
  CreatePaymentOrderResponse,
  CreatePaymentOrderResult,
  VerifyPaymentInput,
  VerifyPaymentResponse,
  VerifyPaymentResult,
  PurchaseCourseWithWalletInput,
  PurchaseCourseWithWalletResponse,
  PurchaseCourseWithWalletResult,
} from "../types/payment";

export const paymentService = {
  // ============================================
  // CREATE RAZORPAY PAYMENT ORDER
  // ============================================

  createOrder: async (
    courseId: string,
    couponCode?: string,
  ): Promise<CreatePaymentOrderResult> => {
    const input: CreatePaymentOrderInput = {};

    const normalizedCouponCode = couponCode
      ?.trim()
      .toUpperCase();

    if (normalizedCouponCode) {
      input.couponCode = normalizedCouponCode;
    }

    const response =
      await apiClient.post<CreatePaymentOrderResponse>(
        API_ROUTES.payments.createOrder(courseId),
        input,
      );

    if (!response.data.data) {
      throw new Error("Payment order response is empty");
    }

    return response.data.data;
  },

  // ============================================
  // VERIFY RAZORPAY PAYMENT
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

  // ============================================
  // PURCHASE COURSE WITH WALLET
  // ============================================

  purchaseWithWallet: async (
    courseId: string,
    input: PurchaseCourseWithWalletInput,
  ): Promise<PurchaseCourseWithWalletResult> => {
    const payload: PurchaseCourseWithWalletInput = {
      requestId: input.requestId,

      expectedAmount: input.expectedAmount,
    };

    const normalizedCouponCode = input.couponCode
      ?.trim()
      .toUpperCase();

    if (normalizedCouponCode) {
      payload.couponCode = normalizedCouponCode;
    }

    const response =
      await apiClient.post<PurchaseCourseWithWalletResponse>(
        API_ROUTES.payments.purchaseWithWallet(courseId),
        payload,
      );

    if (!response.data.data) {
      throw new Error(
        "Wallet purchase response is empty",
      );
    }

    return response.data.data;
  },
};