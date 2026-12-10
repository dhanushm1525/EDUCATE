import { useId, useState } from "react";
import {
  Gift,
  ChevronDown,
  ChevronUp,
  Loader2,
  RefreshCw,
  Ticket,
  AlertCircle,
} from "lucide-react";

import AvailableCouponCard from "./AvailableCouponCard";
import type { AvailableCoupon } from "../../../types/coupon";

interface AvailableCouponsProps {
  coupons: AvailableCoupon[];
  appliedCouponCode?: string;
  isLoading: boolean;
  errorMessage: string;
  disabled: boolean;
  onApply: (couponCode: string) => void;
  onRetry: () => void;
}

interface CouponsErrorStateProps {
  errorMessage: string;
  disabled: boolean;
  onRetry: () => void;
}

interface CouponsListProps {
  coupons: AvailableCoupon[];
  appliedCouponCode?: string;
  hasAppliedCoupon: boolean;
  disabled: boolean;
  onApply: (couponCode: string) => void;
}

// ============================================
// STATE SUBCOMPONENTS
// ============================================

function CouponsLoadingState() {
  return (
    <div
      role="status"
      className="flex items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-6"
    >
      <Loader2 size={18} className="animate-spin text-indigo-600" aria-hidden="true" />
      <span className="text-sm text-slate-500">Finding available coupons...</span>
    </div>
  );
}

function CouponsErrorState({ errorMessage, disabled, onRetry }: CouponsErrorStateProps) {
  return (
    <div role="alert" className="space-y-3 rounded-lg border border-red-200 bg-red-50 p-3">
      <div className="flex items-start gap-2">
        <AlertCircle size={16} className="mt-0.5 shrink-0 text-red-600" aria-hidden="true" />
        <p className="text-xs text-red-700">{errorMessage}</p>
      </div>

      <button
        type="button"
        disabled={disabled}
        onClick={onRetry}
        className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <RefreshCw size={14} aria-hidden="true" />
        Try again
      </button>
    </div>
  );
}

function CouponsEmptyState() {
  return (
    <div className="space-y-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 py-6 text-center">
      <Ticket size={24} className="mx-auto text-slate-400" aria-hidden="true" />
      <p className="text-sm font-medium text-slate-700">No available coupons</p>
      <p className="text-xs leading-relaxed text-slate-500">
        There are currently no public coupons available for you. You can still enter a coupon code
        manually.
      </p>
    </div>
  );
}

function CouponsList({
  coupons,
  appliedCouponCode,
  hasAppliedCoupon,
  disabled,
  onApply,
}: CouponsListProps) {
  return (
    <>
      {hasAppliedCoupon && (
        <p className="rounded-lg bg-slate-100 p-3 text-xs text-slate-600">
          Remove your currently applied coupon before applying another coupon.
        </p>
      )}

      <div className="max-h-96 space-y-3 overflow-y-auto">
        {coupons.map((coupon) => (
          <AvailableCouponCard
            key={coupon.couponId}
            coupon={coupon}
            isApplied={appliedCouponCode === coupon.couponCode}
            disabled={disabled || hasAppliedCoupon}
            onApply={onApply}
          />
        ))}
      </div>

      <p className="text-xs text-slate-500">
        Coupon eligibility and pricing will be verified when you apply a coupon.
      </p>
    </>
  );
}

// ============================================
// MAIN COMPONENT
// ============================================

export default function AvailableCoupons({
  coupons,
  appliedCouponCode,
  isLoading,
  errorMessage,
  disabled,
  onApply,
  onRetry,
}: AvailableCouponsProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const contentId = useId();

  const hasAppliedCoupon = Boolean(appliedCouponCode);
  const showCountInHeader = !isLoading && !errorMessage;
  const headerLabel = showCountInHeader
    ? `View available coupons (${coupons.length})`
    : "View available coupons";

  const renderContent = () => {
    if (isLoading) {
      return <CouponsLoadingState />;
    }

    if (errorMessage) {
      return (
        <CouponsErrorState errorMessage={errorMessage} disabled={disabled} onRetry={onRetry} />
      );
    }

    if (coupons.length === 0) {
      return <CouponsEmptyState />;
    }

    return (
      <CouponsList
        coupons={coupons}
        appliedCouponCode={appliedCouponCode}
        hasAppliedCoupon={hasAppliedCoupon}
        disabled={disabled}
        onApply={onApply}
      />
    );
  };

  return (
    <section className="space-y-3">
      <button
        type="button"
        aria-expanded={isExpanded}
        aria-controls={contentId}
        onClick={() => setIsExpanded((current) => !current)}
        className="flex w-full items-center justify-between gap-2 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-3 text-left transition hover:bg-indigo-100"
      >
        <span className="flex items-center gap-2">
          <Gift size={18} className="shrink-0 text-indigo-600" aria-hidden="true" />
          <span className="text-sm font-medium text-indigo-700">{headerLabel}</span>
        </span>

        {isExpanded ? (
          <ChevronUp size={16} className="shrink-0 text-indigo-600" aria-hidden="true" />
        ) : (
          <ChevronDown size={16} className="shrink-0 text-indigo-600" aria-hidden="true" />
        )}
      </button>

      <div id={contentId} hidden={!isExpanded}>
        <div className="space-y-3" aria-busy={isLoading}>
          {renderContent()}
        </div>
      </div>
    </section>
  );
}
