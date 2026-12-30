import { apiClient } from "./apiClient";

import { API_ROUTES } from "../constants/apiRoutes";

import type {
    SubscriptionPlan,
    SubscriptionBillingPeriod,
    SubscriptionApiResponse,
    MySubscriptionResult,
    SaveSubscriptionPlanInput,
    CreateSubscriptionOrderInput,
    CreateSubscriptionOrderResult,
    VerifySubscriptionPaymentInput,
    PurchaseSubscriptionWithWalletInput,
    SubscriptionPurchaseResult,
    SubscriptionPaymentHistoryResult,
    SubscriptionPaymentHistoryQuery,
    RefreshSubscriptionPaymentResult,
    AdminSubscriptionsQuery,
    AdminSubscriptionsResult,
} from "../types/subscription";

// ============================================
// SUBSCRIPTION RESPONSE VALIDATION
// ============================================

function getResponseData<T>(
    response: SubscriptionApiResponse<T>,
): T {
    if (
        !response.success ||
        response.data === undefined ||
        response.data === null
    ) {
        throw new Error(
            response.message ||
            "Invalid subscription response",
        );
    }

    return response.data;
}

// ============================================
// SUBSCRIPTION SERVICE
// ============================================

export const subscriptionService = {
    // ============================================
    // GET AVAILABLE SUBSCRIPTION PLANS
    // ============================================

    getPlans: async (): Promise<SubscriptionPlan[]> => {
        const response = await apiClient.get<
            SubscriptionApiResponse<SubscriptionPlan[]>
        >(
            API_ROUTES.subscriptions.getPlans,
        );

        return getResponseData(response.data);
    },

    // ============================================
    // GET MY SUBSCRIPTION
    // ============================================

    getMySubscription:
        async (): Promise<MySubscriptionResult> => {
            const response = await apiClient.get<
                SubscriptionApiResponse<MySubscriptionResult>
            >(
                API_ROUTES.subscriptions.getMine,
            );

            return getResponseData(response.data);
        },

    // ============================================
    // CREATE RAZORPAY SUBSCRIPTION ORDER
    // ============================================

    createOrder: async (
        input: CreateSubscriptionOrderInput,
    ): Promise<CreateSubscriptionOrderResult> => {
        const response = await apiClient.post<
            SubscriptionApiResponse<CreateSubscriptionOrderResult>
        >(
            API_ROUTES.subscriptions.createOrder,

            input,
        );

        return getResponseData(response.data);
    },

    // ============================================
    // VERIFY RAZORPAY SUBSCRIPTION PAYMENT
    // ============================================

    verifyPayment: async (
        input: VerifySubscriptionPaymentInput,
    ): Promise<SubscriptionPurchaseResult> => {
        const response = await apiClient.post<
            SubscriptionApiResponse<SubscriptionPurchaseResult>
        >(
            API_ROUTES.subscriptions.verifyPayment,

            input,
        );

        return getResponseData(response.data);
    },

    // ============================================
    // PURCHASE SUBSCRIPTION WITH WALLET
    // ============================================

    purchaseWithWallet: async (
        input: PurchaseSubscriptionWithWalletInput,
    ): Promise<SubscriptionPurchaseResult> => {
        const response = await apiClient.post<
            SubscriptionApiResponse<SubscriptionPurchaseResult>
        >(
            API_ROUTES.subscriptions.purchaseWithWallet,

            input,
        );

        return getResponseData(response.data);
    },

    // ============================================
    // GET SUBSCRIPTION PAYMENT HISTORY
    // ============================================

    getPayments: async (
        query: SubscriptionPaymentHistoryQuery,
    ): Promise<SubscriptionPaymentHistoryResult> => {
        const response = await apiClient.get<
            SubscriptionApiResponse<SubscriptionPaymentHistoryResult>
        >(
            API_ROUTES.subscriptions.getPayments,
            {
                params: {
                    page: query.page,

                    limit: query.limit,
                },
            },
        );

        return getResponseData(response.data);
    },

    // ============================================
    // REFRESH SUBSCRIPTION PAYMENT
    // ============================================

    refreshPayment: async (
        paymentId: string,
    ): Promise<RefreshSubscriptionPaymentResult> => {
        const response = await apiClient.post<
            SubscriptionApiResponse<RefreshSubscriptionPaymentResult>
        >(
            API_ROUTES.subscriptions.refreshPayment(
                paymentId,
            ),
        );

        return getResponseData(response.data);
    },

    // ============================================
    // CANCEL SUBSCRIPTION CHECKOUT
    // ============================================

    cancelPayment: async (
        paymentId: string,
    ): Promise<RefreshSubscriptionPaymentResult> => {
        const response = await apiClient.post<
            SubscriptionApiResponse<RefreshSubscriptionPaymentResult>
        >(
            API_ROUTES.subscriptions.cancelPayment(
                paymentId,
            ),
        );

        return getResponseData(response.data);
    },

    // ============================================
    // ADMIN: GET ALL SUBSCRIPTION PLANS
    // ============================================

    getAllPlans: async (): Promise<SubscriptionPlan[]> => {
        const response = await apiClient.get<
            SubscriptionApiResponse<SubscriptionPlan[]>
        >(
            API_ROUTES.subscriptions.getAllPlans,
        );

        return getResponseData(response.data);
    },

    // ============================================
    // ADMIN: SAVE SUBSCRIPTION PLAN
    // ============================================

    savePlan: async (
        billingPeriod: SubscriptionBillingPeriod,

        input: SaveSubscriptionPlanInput,
    ): Promise<SubscriptionPlan> => {
        const response = await apiClient.put<
            SubscriptionApiResponse<SubscriptionPlan>
        >(
            API_ROUTES.subscriptions.savePlan(
                billingPeriod,
            ),

            input,
        );

        return getResponseData(response.data);
    },

    // ============================================
    // ADMIN: GET ALL SUBSCRIBERS
    // ============================================

    getAllSubscriptions: async (
        query: AdminSubscriptionsQuery,
    ): Promise<AdminSubscriptionsResult> => {
        const response = await apiClient.get<
            SubscriptionApiResponse<AdminSubscriptionsResult>
        >(
            API_ROUTES.subscriptions.getAllSubscriptions,
            {
                params: {
                    page: query.page,

                    limit: query.limit,

                    status:
                        query.status === "all"
                            ? undefined
                            : query.status,
                },
            },
        );

        return getResponseData(response.data);
    },
};