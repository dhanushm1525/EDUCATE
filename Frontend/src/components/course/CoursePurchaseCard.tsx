import type { Course } from "../../types/course";

import type { CouponCheckoutProps } from "../../types/couponCheckout";

import { BookOpen, LoaderCircle, ShieldCheck } from "lucide-react";

import WishlistButton from "../wishlist/WishlistButton";

import CouponApplySection from "./coupon/CouponApplySection";

import CouponPriceSummary from "./coupon/CouponPriceSummary";

import AvailableCoupons from "./coupon/AvailableCoupons";

import { formatCouponAmount } from "../../utils/coupon";

interface CoursePurchaseCardProps {
  course: Course;

  isOwnCourse: boolean;

  onEnroll: () => void;

  onGoToLearning: () => void;

  isEnrolled: boolean;

  enrolling: boolean;

  checkingEnrollment: boolean;

  couponCheckout?: CouponCheckoutProps;
}

// ============================================
// FORMAT COURSE PRICE
// ============================================

function formatPrice(price: number): string {
  if (price <= 0) {
    return "Free";
  }

  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(price);
}

// ============================================
// FORMAT COURSE DURATION
// ============================================

function formatDuration(duration: number): string {
  if (duration <= 0) {
    return "Not specified";
  }

  const hours = Math.floor(duration / 60);

  const minutes = duration % 60;

  if (hours === 0) {
    return `${minutes} minutes`;
  }

  if (minutes === 0) {
    return `${hours} hours`;
  }

  return `${hours} hours ${minutes} minutes`;
}

// ============================================
// COURSE PURCHASE CARD
// ============================================

export default function CoursePurchaseCard({
  course,
  isOwnCourse,
  onEnroll,
  onGoToLearning,
  isEnrolled,
  enrolling,
  checkingEnrollment,
  couponCheckout,
}: CoursePurchaseCardProps) {
  // ============================================
  // COURSE PRICING
  // ============================================

  const hasDiscount = course.price > 0 && course.discount > 0 && course.finalPrice < course.price;

  const savings = hasDiscount ? course.price - course.finalPrice : 0;

  const isFree = course.finalPrice <= 0;

  // ============================================
  // COUPON ELIGIBILITY
  // ============================================

  const canUseCoupon =
    !isFree && !isOwnCourse && !isEnrolled && !checkingEnrollment && Boolean(couponCheckout);

  const appliedCoupon = canUseCoupon ? (couponCheckout?.appliedCoupon ?? null) : null;

  const isApplyingCoupon = canUseCoupon && Boolean(couponCheckout?.isApplying);

  // ============================================
  // DISPLAY PRICING
  // ============================================

  const payablePrice = appliedCoupon
    ? formatCouponAmount(appliedCoupon.finalAmount)
    : formatPrice(course.finalPrice);

  const buttonDisabled = isOwnCourse || checkingEnrollment || enrolling || isApplyingCoupon;

  // ============================================
  // RENDER PURCHASE CARD
  // ============================================

  return (
    <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-bold text-slate-900">
        {isOwnCourse || isEnrolled ? "Your course" : "Get this course"}
      </h2>

      {/* ============================================
          COURSE PRICE
      ============================================ */}

      <div className="mt-5">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-3xl font-extrabold text-slate-900">{payablePrice}</span>

          {(hasDiscount || appliedCoupon) && (
            <span className="text-sm text-slate-400 line-through">
              {formatPrice(hasDiscount ? course.price : course.finalPrice)}
            </span>
          )}
        </div>

        {hasDiscount && (
          <div className="mt-2 space-y-1">
            <p className="text-sm font-semibold text-green-700">
              {course.discount}% course discount
            </p>

            <p className="text-xs text-slate-500">Course discount saves {formatPrice(savings)}</p>
          </div>
        )}

        {appliedCoupon && (
          <p className="mt-2 text-xs font-medium text-emerald-700">
            Additional coupon savings of {formatCouponAmount(appliedCoupon.discountAmount)}
          </p>
        )}
      </div>

      {/* ============================================
          COUPON APPLICATION AND DISCOVERY
      ============================================ */}

      {canUseCoupon && couponCheckout && (
        <div className="mt-5 space-y-4">
          {/* MANUAL COUPON APPLICATION */}

          <CouponApplySection
            couponCode={couponCheckout.couponCode}
            appliedCoupon={appliedCoupon}
            isApplying={couponCheckout.isApplying}
            errorMessage={couponCheckout.errorMessage}
            disabled={enrolling}
            onCodeChange={couponCheckout.onCodeChange}
            onApply={couponCheckout.onApply}
            onRemove={couponCheckout.onRemove}
          />

          {/* AVAILABLE PUBLIC COUPONS */}

          <AvailableCoupons
            coupons={couponCheckout.discovery.coupons}
            appliedCouponCode={appliedCoupon?.couponCode}
            isLoading={couponCheckout.discovery.isLoading}
            errorMessage={couponCheckout.discovery.errorMessage}
            disabled={enrolling || couponCheckout.isApplying}
            onApply={couponCheckout.discovery.onApply}
            onRetry={couponCheckout.discovery.onRetry}
          />
        </div>
      )}

      {/* ============================================
          COUPON PRICING SUMMARY
      ============================================ */}

      {appliedCoupon && (
        <div className="mt-4">
          <CouponPriceSummary appliedCoupon={appliedCoupon} />
        </div>
      )}

      {/* ============================================
          ENROLLMENT / PAYMENT BUTTON
      ============================================ */}

      <button
        type="button"
        onClick={isEnrolled ? onGoToLearning : onEnroll}
        disabled={buttonDisabled}
        className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isOwnCourse ? (
          "You created this course"
        ) : checkingEnrollment || enrolling || isApplyingCoupon ? (
          <>
            <LoaderCircle size={17} className="animate-spin" />

            {checkingEnrollment
              ? "Checking enrollment..."
              : isApplyingCoupon
                ? "Validating coupon..."
                : isFree
                  ? "Enrolling..."
                  : "Processing payment..."}
          </>
        ) : isEnrolled ? (
          <>
            <BookOpen size={17} />
            Go to Learning
          </>
        ) : isFree ? (
          "Enroll for free"
        ) : (
          `Pay ${payablePrice}`
        )}
      </button>

      {/* ============================================
          WISHLIST
      ============================================ */}

      {!isOwnCourse && !isEnrolled && !checkingEnrollment && !enrolling && (
        <div className="mt-3">
          <WishlistButton course={course} isEnrolled={isEnrolled} variant="full" />
        </div>
      )}

      {/* ============================================
          PAYMENT SECURITY
      ============================================ */}

      {!isFree && !isEnrolled && !isOwnCourse && (
        <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-xs text-slate-500">
          <ShieldCheck size={14} />
          Secure checkout powered by Razorpay
        </p>
      )}

      {/* ============================================
          COURSE INFORMATION
      ============================================ */}

      <div className="mt-6 border-t border-slate-100 pt-5">
        <h3 className="font-semibold text-slate-900">Course information</h3>

        <ul className="mt-4 space-y-3 text-sm text-slate-600">
          <li className="flex justify-between gap-3">
            <span>Level</span>

            <span className="font-medium text-slate-900">{course.level}</span>
          </li>

          <li className="flex justify-between gap-3">
            <span>Language</span>

            <span className="font-medium text-slate-900">{course.language || "Not specified"}</span>
          </li>

          <li className="flex justify-between gap-3">
            <span>Duration</span>

            <span className="text-right font-medium text-slate-900">
              {formatDuration(course.duration)}
            </span>
          </li>

          <li className="flex justify-between gap-3">
            <span>Students</span>

            <span className="font-medium text-slate-900">{course.totalStudents ?? 0}</span>
          </li>
        </ul>
      </div>
    </aside>
  );
}
