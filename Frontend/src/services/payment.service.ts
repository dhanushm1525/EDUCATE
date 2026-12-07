
import { apiClient } from "./apiClient";
import { API_ROUTES } from "../constants/apiRoutes";

import type {
  CreatePaymentOrderResponse,
  CreatePaymentOrderResult,
  VerifyPaymentInput,
  VerifyPaymentResponse,
  VerifyPaymentResult,
} from "../types/payment";

export const paymentService = {
  createOrder: async (courseId: string): Promise<CreatePaymentOrderResult> => {
    const response = await apiClient.post<CreatePaymentOrderResponse>(
      API_ROUTES.payments.createOrder(courseId),
    );

    if (!response.data.data) {
      throw new Error("Payment order response is empty");
    }

    return response.data.data;
  },

  verifyPayment: async (
    input: VerifyPaymentInput,
  ): Promise<VerifyPaymentResult> => {
    const response = await apiClient.post<VerifyPaymentResponse>(
      API_ROUTES.payments.verify,
      input,
    );

    if (!response.data.data) {
      throw new Error("Payment verification response is empty");
    }

    return response.data.data;
  },
};
