import { CouponValidationResponseDTO } from "./CouponValidationResponseDTO";

export interface AvailableCouponResponseDTO
    extends CouponValidationResponseDTO {
    description?: string;
    expiresAt: string;
}