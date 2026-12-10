import { Coupon } from "../entities/Coupon";
import { CouponDiscountType } from "../../shared/enums/CouponDiscountType";
import { CouponVisibility } from "../../shared/enums/CouponVisibility";
import { AppError } from "../../shared/errors/AppError";
import { HttpStatusCode } from "../../shared/enums/HttpStatusCode";

export class CouponPolicy {
    static normalizeCode(code: string): string {
        return code.trim().toUpperCase();
    }

    static validateCode(code: string): void {
        const normalizedCode = this.normalizeCode(code);

        if (!/^[A-Z0-9_-]{3,30}$/.test(normalizedCode)) {
            throw new AppError(
                "Coupon code must contain 3 to 30 letters, numbers, underscores or hyphens",
                HttpStatusCode.BAD_REQUEST,
            );
        }
    }

    static validateVisibility(
        visibility: CouponVisibility,
    ): void {
        if (!Object.values(CouponVisibility).includes(visibility)) {
            throw new AppError(
                "Invalid coupon visibility",
                HttpStatusCode.BAD_REQUEST,
            );
        }
    }

    static isPubliclyDiscoverable(coupon: Coupon): boolean {
        return coupon.visibility === CouponVisibility.PUBLIC;
    }

    static validateDiscount(
        discountType: CouponDiscountType,
        discountValue: number,
        maxDiscountAmount?: number,
    ): void {
        if (!Object.values(CouponDiscountType).includes(discountType)) {
            throw new AppError(
                "Invalid coupon discount type",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        if (
            !Number.isSafeInteger(discountValue) ||
            discountValue <= 0
        ) {
            throw new AppError(
                "Discount value must be a positive integer",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        if (
            discountType === CouponDiscountType.PERCENTAGE &&
            discountValue > 100
        ) {
            throw new AppError(
                "Percentage discount cannot exceed 100%",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        if (maxDiscountAmount !== undefined) {
            if (discountType !== CouponDiscountType.PERCENTAGE) {
                throw new AppError(
                    "Maximum discount is only applicable to percentage coupons",
                    HttpStatusCode.BAD_REQUEST,
                );
            }

            if (
                !Number.isSafeInteger(maxDiscountAmount) ||
                maxDiscountAmount <= 0
            ) {
                throw new AppError(
                    "Maximum discount amount must be a positive integer",
                    HttpStatusCode.BAD_REQUEST,
                );
            }
        }
    }

    static validateMinPurchaseAmount(amount: number): void {
        if (!Number.isSafeInteger(amount) || amount < 0) {
            throw new AppError(
                "Minimum purchase amount must be a non-negative integer",
                HttpStatusCode.BAD_REQUEST,
            );
        }
    }

    static validateUsageLimits(
        usageLimit: number | undefined,
        perUserLimit: number,
    ): void {
        if (
            usageLimit !== undefined &&
            (!Number.isSafeInteger(usageLimit) || usageLimit <= 0)
        ) {
            throw new AppError(
                "Usage limit must be a positive integer",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        if (
            !Number.isSafeInteger(perUserLimit) ||
            perUserLimit <= 0
        ) {
            throw new AppError(
                "Per-user usage limit must be a positive integer",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        if (
            usageLimit !== undefined &&
            perUserLimit > usageLimit
        ) {
            throw new AppError(
                "Per-user usage limit cannot exceed total usage limit",
                HttpStatusCode.BAD_REQUEST,
            );
        }
    }

    static validateValidityPeriod(
        startsAt: Date,
        expiresAt: Date,
    ): void {
        if (
            !Number.isFinite(startsAt.getTime()) ||
            !Number.isFinite(expiresAt.getTime())
        ) {
            throw new AppError(
                "Invalid coupon validity dates",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        if (expiresAt.getTime() <= startsAt.getTime()) {
            throw new AppError(
                "Coupon expiry date must be after its start date",
                HttpStatusCode.BAD_REQUEST,
            );
        }
    }

    static validateApplicableCourses(courseIds: string[]): void {
        const objectIdPattern = /^[a-f\d]{24}$/i;

        if (courseIds.some((id) => !objectIdPattern.test(id))) {
            throw new AppError(
                "Invalid applicable course ID",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        const normalizedIds = courseIds.map((id) => id.toLowerCase());

        if (new Set(normalizedIds).size !== courseIds.length) {
            throw new AppError(
                "Applicable courses cannot contain duplicates",
                HttpStatusCode.BAD_REQUEST,
            );
        }
    }

    static validateConfiguration(coupon: Coupon): void {
        this.validateCode(coupon.code);

        this.validateVisibility(coupon.visibility);

        this.validateDiscount(
            coupon.discountType,
            coupon.discountValue,
            coupon.maxDiscountAmount,
        );

        this.validateMinPurchaseAmount(coupon.minPurchaseAmount);

        this.validateUsageLimits(
            coupon.usageLimit,
            coupon.perUserLimit,
        );

        this.validateValidityPeriod(
            coupon.startsAt,
            coupon.expiresAt,
        );

        this.validateApplicableCourses(
            coupon.applicableCourseIds,
        );

        if (
            !Number.isSafeInteger(coupon.version) ||
            coupon.version < 0
        ) {
            throw new AppError(
                "Invalid coupon version",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        if (
            !Number.isSafeInteger(coupon.usedCount) ||
            coupon.usedCount < 0 ||
            !Number.isSafeInteger(coupon.reservedCount) ||
            coupon.reservedCount < 0
        ) {
            throw new AppError(
                "Invalid coupon usage counters",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        if (
            coupon.usageLimit !== undefined &&
            coupon.usedCount + coupon.reservedCount >
            coupon.usageLimit
        ) {
            throw new AppError(
                "Usage limit cannot be lower than existing coupon allocations",
                HttpStatusCode.BAD_REQUEST,
            );
        }
    }

    static validateEligibility(
        coupon: Coupon,
        courseId: string,
        purchaseAmount: number,
        userUsageCount: number,
        now: Date = new Date(),
    ): void {
        if (
            !Number.isSafeInteger(purchaseAmount) ||
            purchaseAmount <= 0
        ) {
            throw new AppError(
                "Coupons can only be applied to valid paid courses",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        if (
            !Number.isSafeInteger(userUsageCount) ||
            userUsageCount < 0
        ) {
            throw new AppError(
                "Invalid coupon usage count",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        if (!coupon.isActive) {
            throw new AppError(
                "This coupon is inactive",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        if (now.getTime() < coupon.startsAt.getTime()) {
            throw new AppError(
                "This coupon is not yet available",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        if (now.getTime() >= coupon.expiresAt.getTime()) {
            throw new AppError(
                "This coupon has expired",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        if (
            coupon.applicableCourseIds.length > 0 &&
            !coupon.applicableCourseIds.some(
                (id) => id.toLowerCase() === courseId.toLowerCase(),
            )
        ) {
            throw new AppError(
                "This coupon is not applicable to this course",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        if (purchaseAmount < coupon.minPurchaseAmount) {
            throw new AppError(
                "Minimum purchase amount requirement is not satisfied",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        if (
            coupon.usageLimit !== undefined &&
            coupon.usedCount + coupon.reservedCount >=
            coupon.usageLimit
        ) {
            throw new AppError(
                "Coupon usage limit has been reached",
                HttpStatusCode.CONFLICT,
            );
        }

        if (userUsageCount >= coupon.perUserLimit) {
            throw new AppError(
                "You have reached the usage limit for this coupon",
                HttpStatusCode.CONFLICT,
            );
        }
    }
}