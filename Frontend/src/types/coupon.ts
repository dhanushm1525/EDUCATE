// ============================================
// COUPON TYPES
// ============================================

export type CouponDiscountType =
    | "percentage"
    | "fixed";

export type CouponVisibility =
    | "public"
    | "private";

export type CouponRedemptionStatus =
    | "reserved"
    | "redeemed"
    | "released";

// ============================================
// COUPON RECORD
// ============================================

export interface CouponRecord {
    couponId: string;

    code: string;
    description?: string;

    visibility: CouponVisibility;

    discountType: CouponDiscountType;
    discountValue: number;

    minPurchaseAmount: number;
    maxDiscountAmount?: number;

    usageLimit?: number;
    perUserLimit: number;

    usedCount: number;
    reservedCount: number;
    remainingUsage: number | null;

    applicableCourseIds: string[];

    startsAt: string;
    expiresAt: string;

    isActive: boolean;

    createdBy: string;

    createdAt: string;
    updatedAt: string;
}

// ============================================
// CREATE COUPON
// ============================================

export interface CreateCouponInput {
    code: string;
    description?: string;

    visibility?: CouponVisibility;

    discountType: CouponDiscountType;
    discountValue: number;

    minPurchaseAmount?: number;
    maxDiscountAmount?: number;

    usageLimit?: number;
    perUserLimit?: number;

    applicableCourseIds?: string[];

    startsAt: string;
    expiresAt: string;

    isActive?: boolean;
}

// ============================================
// UPDATE COUPON
// ============================================

export interface UpdateCouponInput {
    description?: string;

    visibility?: CouponVisibility;

    discountType?: CouponDiscountType;
    discountValue?: number;

    minPurchaseAmount?: number;
    maxDiscountAmount?: number | null;

    usageLimit?: number | null;
    perUserLimit?: number;

    applicableCourseIds?: string[];

    startsAt?: string;
    expiresAt?: string;
}

// ============================================
// UPDATE COUPON STATUS
// ============================================

export interface UpdateCouponStatusInput {
    isActive: boolean;
}

// ============================================
// COUPON LIST QUERY
// ============================================

export interface CouponListQuery {
    search?: string;

    isActive?: boolean;

    discountType?: CouponDiscountType;

    page: number;
    limit: number;
}

// ============================================
// PAGINATION
// ============================================

export interface CouponPagination {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
}

export interface PaginatedCouponsResult {
    coupons: CouponRecord[];

    pagination: CouponPagination;
}

// ============================================
// COUPON REDEMPTION
// ============================================

export interface CouponRedemptionRecord {
    redemptionId: string;

    couponId: string;
    userId: string;
    courseId: string;

    paymentId?: string;

    couponCode: string;

    originalAmount: number;
    discountAmount: number;
    finalAmount: number;

    status: CouponRedemptionStatus;

    expiresAt: string;

    redeemedAt?: string;
    releasedAt?: string;

    createdAt: string;
    updatedAt: string;
}

export interface CouponRedemptionListQuery {
    userId?: string;

    status?: CouponRedemptionStatus;

    page: number;
    limit: number;
}

export interface PaginatedCouponRedemptionsResult {
    redemptions: CouponRedemptionRecord[];

    pagination: CouponPagination;
}

// ============================================
// VALIDATE COUPON
// ============================================

export interface ValidateCouponInput {
    courseId: string;
    couponCode: string;
}

export interface CouponValidationResult {
    couponId: string;
    couponCode: string;
    courseId: string;

    discountType: CouponDiscountType;
    discountValue: number;

    originalAmount: number;
    discountAmount: number;
    finalAmount: number;

    currency: "INR";
}

// ============================================
// AVAILABLE COUPONS
// ============================================

export interface AvailableCoupon
    extends CouponValidationResult {
    description?: string;

    expiresAt: string;
}

// ============================================
// API RESPONSE
// ============================================

export interface CouponApiResponse<T> {
    success: boolean;
    message?: string;
    data: T;
}