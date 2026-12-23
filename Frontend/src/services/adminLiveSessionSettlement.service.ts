import { apiClient } from "./apiClient";

import { API_ROUTES } from "../constants/apiRoutes";

import type {
  LiveSessionApiResponse,
  LiveSessionPaginationQuery,
} from "../types/liveSession";

import type {
  AdminLiveSessionSettlementReviewFilters,
  AdminLiveSessionSettlementReviewListResult,
  AdminLiveSessionSettlementReviewDetailsResult,
  ApproveAdminLiveSessionSettlementRequest,
  AdminLiveSessionSettlementApprovalResult,
  RejectAdminLiveSessionSettlementRequest,
  AdminLiveSessionSettlementRejectionResult,
} from "../types/adminLiveSessionSettlement";

export const adminLiveSessionSettlementService = {
  // ============================================
  // GET SETTLEMENT REVIEW QUEUE
  // ============================================

  async getReviews(
    filters: AdminLiveSessionSettlementReviewFilters = {},

    signal?: AbortSignal,
  ): Promise<AdminLiveSessionSettlementReviewListResult> {
    const response = await apiClient.get<
      LiveSessionApiResponse<
        AdminLiveSessionSettlementReviewListResult
      >
    >(
      API_ROUTES.adminLiveSessionSettlements.getReviews,

      {
        params: filters,

        signal,
      },
    );

    return response.data.data;
  },

  // ============================================
  // GET SETTLEMENT REVIEW DETAILS
  // ============================================

  async getReviewDetails(
    liveSessionId: string,

    query: LiveSessionPaginationQuery = {},

    signal?: AbortSignal,
  ): Promise<AdminLiveSessionSettlementReviewDetailsResult> {
    const response = await apiClient.get<
      LiveSessionApiResponse<
        AdminLiveSessionSettlementReviewDetailsResult
      >
    >(
      API_ROUTES.adminLiveSessionSettlements
        .getReviewDetails(liveSessionId),

      {
        params: query,

        signal,
      },
    );

    return response.data.data;
  },

  // ============================================
  // APPROVE LIVE SESSION SETTLEMENT
  // ============================================

  async approveSettlement(
    liveSessionId: string,

    payload: ApproveAdminLiveSessionSettlementRequest,
  ): Promise<AdminLiveSessionSettlementApprovalResult> {
    const response = await apiClient.patch<
      LiveSessionApiResponse<
        AdminLiveSessionSettlementApprovalResult
      >
    >(
      API_ROUTES.adminLiveSessionSettlements
        .approveSettlement(liveSessionId),

      payload,
    );

    return response.data.data;
  },

  // ============================================
  // REJECT LIVE SESSION SETTLEMENT
  // ============================================

  rejectSettlement: async (
    liveSessionId: string,

    payload: RejectAdminLiveSessionSettlementRequest,
  ): Promise<AdminLiveSessionSettlementRejectionResult> => {
    const response = await apiClient.patch<
      LiveSessionApiResponse<
        AdminLiveSessionSettlementRejectionResult
      >
    >(
      API_ROUTES.adminLiveSessionSettlements
        .rejectSettlement(liveSessionId),

      payload,
    );

    return response.data.data;
  },
};