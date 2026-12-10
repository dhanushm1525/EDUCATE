import { Pencil, History, Ticket, Power } from "lucide-react";

import { Button } from "../../common/ui/Button";

import { EmptyState } from "../../common/ui/EmptyState";

import CouponStatusBadge from "./CouponStatusBadge";
import CouponVisibilityBadge from "./CouponVisibilityBadge";

import { useCurrentTime } from "../../../hooks/useCurrentTime";

import type { CouponRecord } from "../../../types/coupon";

import { formatCouponAmount, formatCouponDiscount } from "../../../utils/coupon";

interface CouponTableProps {
  coupons: CouponRecord[];

  isProcessing: boolean;

  updatingStatusId: string | null;

  onEdit: (coupon: CouponRecord) => void;

  onToggleStatus: (coupon: CouponRecord) => void;

  onViewRedemptions: (coupon: CouponRecord) => void;
}

const dateFormatter = new Intl.DateTimeFormat("en-IN", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});

function formatDate(value: string): string {
  return dateFormatter.format(new Date(value));
}

export default function CouponTable({
  coupons,
  isProcessing,
  updatingStatusId,
  onEdit,
  onToggleStatus,
  onViewRedemptions,
}: CouponTableProps) {
  // ============================================
  // CURRENT TIMESTAMP
  // ============================================

  const now = useCurrentTime();

  // ============================================
  // EMPTY STATE
  // ============================================

  if (coupons.length === 0) {
    return (
      <EmptyState
        title="No coupons found"
        description="Create a coupon or change your search filters."
        icon={<Ticket size={36} />}
      />
    );
  }

  // ============================================
  // COUPON TABLE
  // ============================================

  return (
    <div
      className="
        overflow-hidden rounded-xl border
        border-slate-800 bg-slate-900
      "
    >
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead
            className="
              border-b border-slate-800
              bg-slate-800/50 text-xs
              uppercase tracking-wide text-slate-400
            "
          >
            <tr>
              <th scope="col" className="px-5 py-4">
                Coupon
              </th>

              <th scope="col" className="px-5 py-4">
                Discount
              </th>

              <th scope="col" className="px-5 py-4">
                Usage
              </th>

              <th scope="col" className="px-5 py-4">
                Scope
              </th>

              <th scope="col" className="px-5 py-4">
                Visibility
              </th>

              <th scope="col" className="px-5 py-4">
                Validity
              </th>

              <th scope="col" className="px-5 py-4">
                Status
              </th>

              <th scope="col" className="px-5 py-4">
                Actions
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-800">
            {coupons.map((coupon) => {
              const occupiedUsage = coupon.usedCount + coupon.reservedCount;

              const usagePercentage = coupon.usageLimit
                ? Math.min(100, (occupiedUsage / coupon.usageLimit) * 100)
                : 0;

              const isUpdating = updatingStatusId === coupon.couponId;

              const isExpired = new Date(coupon.expiresAt).getTime() <= now;

              return (
                <tr key={coupon.couponId} className="transition hover:bg-slate-800/30">
                  {/* ============================================
                      COUPON CODE
                  ============================================ */}

                  <td className="px-5 py-4">
                    <p className="font-semibold text-indigo-400">{coupon.code}</p>

                    {coupon.description && (
                      <p
                        title={coupon.description}
                        className="
                          mt-1 max-w-48 truncate
                          text-xs text-slate-400
                        "
                      >
                        {coupon.description}
                      </p>
                    )}
                  </td>

                  {/* ============================================
                      DISCOUNT
                  ============================================ */}

                  <td className="whitespace-nowrap px-5 py-4">
                    <p className="font-medium text-white">{formatCouponDiscount(coupon)}</p>

                    {coupon.maxDiscountAmount !== undefined && (
                      <p className="mt-1 text-xs text-slate-400">
                        Max {formatCouponAmount(coupon.maxDiscountAmount)}
                      </p>
                    )}

                    {coupon.minPurchaseAmount > 0 && (
                      <p className="mt-1 text-xs text-slate-400">
                        Min {formatCouponAmount(coupon.minPurchaseAmount)}
                      </p>
                    )}
                  </td>

                  {/* ============================================
                      USAGE
                  ============================================ */}

                  <td className="min-w-40 px-5 py-4">
                    <p className="text-slate-200">{coupon.usedCount} redeemed</p>

                    <p className="mt-1 text-xs text-slate-400">{coupon.reservedCount} reserved</p>

                    {coupon.usageLimit !== undefined ? (
                      <>
                        <div
                          className="
                            mt-2 h-1.5 overflow-hidden
                            rounded-full bg-slate-800
                          "
                          role="progressbar"
                          aria-label="Occupied coupon usage"
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-valuenow={Math.round(usagePercentage)}
                        >
                          <div
                            className="
                              h-full rounded-full
                              bg-indigo-500
                            "
                            style={{
                              width: `${usagePercentage}%`,
                            }}
                          />
                        </div>

                        <p className="mt-1 text-xs text-slate-500">
                          {occupiedUsage} / {coupon.usageLimit} occupied
                        </p>
                      </>
                    ) : (
                      <p className="mt-1 text-xs text-slate-500">Unlimited total usage</p>
                    )}

                    <p className="mt-1 text-xs text-slate-500">{coupon.perUserLimit} per user</p>
                  </td>

                  {/* ============================================
                      COUPON SCOPE
                  ============================================ */}

                  <td className="whitespace-nowrap px-5 py-4">
                    <span className="text-slate-300">
                      {coupon.applicableCourseIds.length === 0
                        ? "Platform-wide"
                        : `${coupon.applicableCourseIds.length} course(s)`}
                    </span>
                  </td>

                  {/* ============================================
                      COUPON VISIBILITY
                  ============================================ */}

                  <td className="whitespace-nowrap px-5 py-4">
                    <CouponVisibilityBadge visibility={coupon.visibility} />
                  </td>

                  {/* ============================================
                      VALIDITY
                  ============================================ */}

                  <td className="whitespace-nowrap px-5 py-4">
                    <p className="text-xs text-slate-400">From {formatDate(coupon.startsAt)}</p>

                    <p className="mt-1 text-xs text-slate-300">
                      Until {formatDate(coupon.expiresAt)}
                    </p>
                  </td>

                  {/* ============================================
                      STATUS
                  ============================================ */}

                  <td className="px-5 py-4">
                    <CouponStatusBadge coupon={coupon} now={now} />
                  </td>

                  {/* ============================================
                      ACTIONS
                  ============================================ */}

                  <td className="px-5 py-4">
                    <div className="flex items-center gap-2">
                      {/* Edit coupon */}

                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={isProcessing}
                        title="Edit coupon"
                        aria-label={`Edit ${coupon.code}`}
                        onClick={() => onEdit(coupon)}
                      >
                        <Pencil size={15} />
                      </Button>

                      {/* Redemption history */}

                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={isProcessing}
                        title="View redemption history"
                        aria-label={`View redemptions for ${coupon.code}`}
                        onClick={() => onViewRedemptions(coupon)}
                      >
                        <History size={15} />
                      </Button>

                      {/* Activate / deactivate coupon */}

                      <Button
                        type="button"
                        size="sm"
                        variant={coupon.isActive ? "danger" : "secondary"}
                        loading={isUpdating}
                        disabled={isProcessing || (!coupon.isActive && isExpired)}
                        title={
                          coupon.isActive
                            ? "Deactivate coupon"
                            : isExpired
                              ? "Extend expiry before activation"
                              : "Activate coupon"
                        }
                        onClick={() => onToggleStatus(coupon)}
                      >
                        <Power size={14} />

                        {coupon.isActive ? "Disable" : "Enable"}
                      </Button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
