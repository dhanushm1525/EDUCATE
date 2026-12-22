import { LiveSessionListResponseDTO } from "./LiveSessionListDTO";

// ============================================
// ADMIN SETTLEMENT REVIEW LIST INPUT
// ============================================

export interface GetAdminLiveSessionSettlementReviewsDTO {
  page: number;

  limit: number;

  search?: string;

  teacherId?: string;

  categoryId?: string;

  scheduledFrom?: string;

  scheduledTo?: string;
}

// ============================================
// ADMIN SETTLEMENT REVIEW LIST RESPONSE
// ============================================

export type AdminLiveSessionSettlementReviewListResponseDTO =
  LiveSessionListResponseDTO;