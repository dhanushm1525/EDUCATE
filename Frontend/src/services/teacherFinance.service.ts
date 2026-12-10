import { apiClient } from "./apiClient";

import { API_ROUTES } from "../constants/apiRoutes";

import type {
    FinanceApiResponse,
    FinanceSummary,
    TeacherEarningsQuery,
    TeacherEarningsResult,
    Wallet,
    WalletTransactionsQuery,
    WalletTransactionsResult,
    PayoutRequestsQuery,
    PayoutRequestsResult,
    CreatePayoutRequestInput,
    PayoutOperationResult,
} from "../types/finance";

export const teacherFinanceService = {

    // ============================================
    // GET FINANCIAL SUMMARY
    // ============================================

    getSummary: async (
        signal?: AbortSignal,
    ): Promise<FinanceSummary> => {

        const response =
            await apiClient.get<
                FinanceApiResponse<FinanceSummary>
            >(
                API_ROUTES.teacherFinance.getSummary,
                {
                    signal,
                },
            );

        return response.data.data;
    },

    // ============================================
    // GET TEACHER EARNINGS
    // ============================================

    getEarnings: async (
        query: TeacherEarningsQuery = {},
        signal?: AbortSignal,
    ): Promise<TeacherEarningsResult> => {

        const response =
            await apiClient.get<
                FinanceApiResponse<TeacherEarningsResult>
            >(
                API_ROUTES.teacherFinance.getEarnings,
                {
                    params: query,
                    signal,
                },
            );

        return response.data.data;
    },

    // ============================================
    // GET TEACHER WALLET
    // ============================================

    getWallet: async (
        signal?: AbortSignal,
    ): Promise<Wallet> => {

        const response =
            await apiClient.get<
                FinanceApiResponse<Wallet>
            >(
                API_ROUTES.teacherFinance.getWallet,
                {
                    signal,
                },
            );

        return response.data.data;
    },

    // ============================================
    // GET WALLET TRANSACTIONS
    // ============================================

    getWalletTransactions: async (
        query: WalletTransactionsQuery = {},
        signal?: AbortSignal,
    ): Promise<WalletTransactionsResult> => {

        const response =
            await apiClient.get<
                FinanceApiResponse<WalletTransactionsResult>
            >(
                API_ROUTES.teacherFinance
                    .getWalletTransactions,
                {
                    params: query,
                    signal,
                },
            );

        return response.data.data;
    },

    // ============================================
    // GET PAYOUT REQUESTS
    // ============================================

    getPayouts: async (
        query: PayoutRequestsQuery = {},
        signal?: AbortSignal,
    ): Promise<PayoutRequestsResult> => {

        const response =
            await apiClient.get<
                FinanceApiResponse<PayoutRequestsResult>
            >(
                API_ROUTES.teacherFinance.getPayouts,
                {
                    params: query,
                    signal,
                },
            );

        return response.data.data;
    },

    // ============================================
    // CREATE PAYOUT REQUEST
    // ============================================

    createPayout: async (
        input: CreatePayoutRequestInput,
    ): Promise<PayoutOperationResult> => {

        const response =
            await apiClient.post<
                FinanceApiResponse<PayoutOperationResult>
            >(
                API_ROUTES.teacherFinance.createPayout,
                input,
            );

        return response.data.data;
    },
};