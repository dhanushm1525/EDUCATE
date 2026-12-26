import { apiClient } from "./apiClient";

import { API_ROUTES } from "../constants/apiRoutes";

import type {
    StudentWallet,
    StudentWalletApiResponse,
    StudentWalletTransactionsQuery,
    StudentWalletTransactionsResult,
    CreateStudentWalletRechargeOrderInput,
    StudentWalletRechargeOrderResult,
    VerifyStudentWalletRechargeInput,
    StudentWalletRechargeVerificationResult,
} from "../types/studentWallet";

export const studentWalletService = {
    // ============================================
    // GET STUDENT WALLET
    // ============================================

    getWallet: async (
        signal?: AbortSignal,
    ): Promise<StudentWallet> => {
        const response =
            await apiClient.get<
                StudentWalletApiResponse<StudentWallet>
            >(
                API_ROUTES.studentWallet.getWallet,

                {
                    signal,
                },
            );

        return response.data.data;
    },

    // ============================================
    // GET STUDENT WALLET TRANSACTIONS
    // ============================================

    getTransactions: async (
        query: StudentWalletTransactionsQuery = {},

        signal?: AbortSignal,
    ): Promise<StudentWalletTransactionsResult> => {
        const response =
            await apiClient.get<
                StudentWalletApiResponse<StudentWalletTransactionsResult>
            >(
                API_ROUTES.studentWallet.getTransactions,

                {
                    params: query,

                    signal,
                },
            );

        return response.data.data;
    },

    // ============================================
    // CREATE STUDENT WALLET RECHARGE ORDER
    // ============================================

    createRechargeOrder: async (
        input: CreateStudentWalletRechargeOrderInput,
    ): Promise<StudentWalletRechargeOrderResult> => {
        const response =
            await apiClient.post<
                StudentWalletApiResponse<StudentWalletRechargeOrderResult>
            >(
                API_ROUTES.studentWallet.createRechargeOrder,

                input,
            );

        return response.data.data;
    },

    // ============================================
    // VERIFY STUDENT WALLET RECHARGE
    // ============================================

    verifyRecharge: async (
        input: VerifyStudentWalletRechargeInput,
    ): Promise<StudentWalletRechargeVerificationResult> => {
        const response =
            await apiClient.post<
                StudentWalletApiResponse<StudentWalletRechargeVerificationResult>
            >(
                API_ROUTES.studentWallet.verifyRecharge,

                input,
            );

        return response.data.data;
    },
};