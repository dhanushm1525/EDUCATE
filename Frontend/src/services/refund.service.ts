import { apiClient } from "./apiClient";

import { API_ROUTES } from "../constants/apiRoutes";

import type {
    Refund,
    RefundFilters,
    MyRefundsResult,
    RefundApiResponse,
} from "../types/refund";

export const refundService = {
    // ============================================
    // GET MY REFUND HISTORY
    // ============================================

    async getMine(
        filters: RefundFilters = {},
    ): Promise<MyRefundsResult> {
        const response = await apiClient.get<
            RefundApiResponse<MyRefundsResult>
        >(
            API_ROUTES.refunds.getMine,

            {
                params: filters,
            },
        );

        return response.data.data;
    },

    // ============================================
    // REFRESH EXISTING LIVE SESSION REFUND
    // ============================================

    async refresh(
        refundId: string,
    ): Promise<Refund> {
        const response = await apiClient.post<
            RefundApiResponse<Refund>
        >(
            API_ROUTES.refunds.refresh(refundId),
        );

        return response.data.data;
    },
};