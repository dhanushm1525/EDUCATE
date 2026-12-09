import {
  CouponRedemptionResponseDTO,
} from "./CouponRedemptionResponseDTO";

export interface PaginatedCouponRedemptionsDTO {
  redemptions: CouponRedemptionResponseDTO[];

  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}