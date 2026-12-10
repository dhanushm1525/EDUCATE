import { apiClient } from "./apiClient";

import { API_ROUTES } from "../constants/apiRoutes";

import type {
    FinanceApiResponse,
    FinanceSummary,
    AdminEarningsQuery,
    TeacherEarningsResult,
    AdminPayoutRequestsQuery,
    PayoutRequestsResult,
    RejectPayoutInput,
    SettlePayoutInput,
    PayoutOperationResult,
} from "../types/finance";

export const adminFinanceService = {

    // ============================================
    // GET PLATFORM FINANCIAL SUMMARY
    // ============================================

    getSummary: async (
        signal?: AbortSignal,
    ): Promise<FinanceSummary> => {

        const response =
            await apiClient.get<
                FinanceApiResponse<FinanceSummary>
            >(
                API_ROUTES.adminFinance.getSummary,
                {
                    signal,
                },
            );

        return response.data.data;
    },

    // ============================================
    // GET ALL TEACHER EARNINGS
    // ============================================

    getEarnings: async (
        query: AdminEarningsQuery = {},
        signal?: AbortSignal,
    ): Promise<TeacherEarningsResult> => {

        const response =
            await apiClient.get<
                FinanceApiResponse<TeacherEarningsResult>
            >(
                API_ROUTES.adminFinance.getEarnings,
                {
                    params: query,
                    signal,
                },
            );

        return response.data.data;
    },

    // ============================================
    // GET ALL PAYOUT REQUESTS
    // ============================================

    getPayouts: async (
        query: AdminPayoutRequestsQuery = {},
        signal?: AbortSignal,
    ): Promise<PayoutRequestsResult> => {

        const response =
            await apiClient.get<
                FinanceApiResponse<PayoutRequestsResult>
            >(
                API_ROUTES.adminFinance.getPayouts,
                {
                    params: query,
                    signal,
                },
            );

        return response.data.data;
    },

    // ============================================
    // APPROVE PAYOUT
    // ============================================

    approvePayout: async (
        payoutId: string,
    ): Promise<PayoutOperationResult> => {

        const response =
            await apiClient.patch<
                FinanceApiResponse<PayoutOperationResult>
            >(
                API_ROUTES.adminFinance
                    .approvePayout(payoutId),
                {},
            );

        return response.data.data;
    },

    // ============================================
    // REJECT PAYOUT
    // ============================================

    rejectPayout: async (
        payoutId: string,
        input: RejectPayoutInput,
    ): Promise<PayoutOperationResult> => {

        const response =
            await apiClient.patch<
                FinanceApiResponse<PayoutOperationResult>
            >(
                API_ROUTES.adminFinance
                    .rejectPayout(payoutId),
                input,
            );

        return response.data.data;
    },

    // ============================================
    // SETTLE PAYOUT
    // ============================================

    settlePayout: async (
        payoutId: string,
        input: SettlePayoutInput,
    ): Promise<PayoutOperationResult> => {

        const response =
            await apiClient.patch<
                FinanceApiResponse<PayoutOperationResult>
            >(
                API_ROUTES.adminFinance
                    .settlePayout(payoutId),
                input,
            );

        return response.data.data;
    },
};