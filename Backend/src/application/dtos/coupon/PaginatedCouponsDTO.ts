import { CouponResponseDTO } from "./CouponResponseDTO";

export interface PaginatedCouponsDTO {
    coupons: CouponResponseDTO[];

    pagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
}