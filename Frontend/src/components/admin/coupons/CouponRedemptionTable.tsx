import { History } from "lucide-react";

import { EmptyState } from "../../common/ui/EmptyState";

import { StatusBadge } from "../../common/ui/StatusBadge";

import { formatCouponAmount } from "../../../utils/coupon";

import type { CouponRedemptionRecord } from "../../../types/coupon";

interface CouponRedemptionTableProps {
  redemptions: CouponRedemptionRecord[];
}

const dateFormatter = new Intl.DateTimeFormat("en-IN", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

function formatDate(value?: string): string {
  if (!value) {
    return "—";
  }

  return dateFormatter.format(new Date(value));
}

export default function CouponRedemptionTable({ redemptions }: CouponRedemptionTableProps) {
  // ============================================
  // EMPTY STATE
  // ============================================

  if (redemptions.length === 0) {
    return (
      <EmptyState
        title="No redemption records found"
        description="Coupon usage records will appear here when learners initiate eligible checkout attempts."
        icon={<History size={36} />}
      />
    );
  }

  // ============================================
  // REDEMPTION TABLE
  // ============================================

  return (
    <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-800 bg-slate-800/50 text-xs uppercase tracking-wide text-slate-400">
            <tr>
              <th scope="col" className="px-4 py-3">
                Learner / Course
              </th>

              <th scope="col" className="px-4 py-3">
                Pricing
              </th>

              <th scope="col" className="px-4 py-3">
                Status
              </th>

              <th scope="col" className="px-4 py-3">
                Timeline
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-800">
            {redemptions.map((redemption) => (
              <tr
                key={redemption.redemptionId}
                className="align-top transition hover:bg-slate-800/30"
              >
                {/* LEARNER AND COURSE */}

                <td className="min-w-52 px-4 py-4">
                  <p className="text-xs text-slate-500">Learner ID</p>

                  <p className="break-all text-xs text-slate-300">{redemption.userId}</p>

                  <p className="mt-3 text-xs text-slate-500">Course ID</p>

                  <p className="break-all text-xs text-slate-300">{redemption.courseId}</p>

                  {redemption.paymentId && (
                    <>
                      <p className="mt-3 text-xs text-slate-500">Payment Record ID</p>

                      <p className="break-all text-xs text-slate-300">{redemption.paymentId}</p>
                    </>
                  )}
                </td>

                {/* PRICING SNAPSHOT */}

                <td className="min-w-40 whitespace-nowrap px-4 py-4">
                  <p className="text-xs text-slate-400">Original amount</p>

                  <p className="text-slate-300">{formatCouponAmount(redemption.originalAmount)}</p>

                  <p className="mt-2 text-xs text-slate-400">Coupon discount</p>

                  <p className="font-medium text-emerald-400">
                    -{formatCouponAmount(redemption.discountAmount)}
                  </p>

                  <p className="mt-2 text-xs text-slate-400">Final order amount</p>

                  <p className="font-semibold text-white">
                    {formatCouponAmount(redemption.finalAmount)}
                  </p>
                </td>

                {/* STATUS */}

                <td className="whitespace-nowrap px-4 py-4">
                  <StatusBadge status={redemption.status} />

                  <p className="mt-2 text-xs text-indigo-400">{redemption.couponCode}</p>
                </td>

                {/* TIMELINE */}

                <td className="min-w-48 px-4 py-4">
                  <p className="text-xs text-slate-500">Reserved at</p>

                  <p className="text-xs text-slate-300">{formatDate(redemption.createdAt)}</p>

                  {redemption.status === "reserved" && (
                    <>
                      <p className="mt-3 text-xs text-slate-500">Reservation expiry</p>

                      <p className="text-xs text-amber-400">{formatDate(redemption.expiresAt)}</p>
                    </>
                  )}

                  {redemption.status === "redeemed" && (
                    <>
                      <p className="mt-3 text-xs text-slate-500">Redeemed at</p>

                      <p className="text-xs text-emerald-400">
                        {formatDate(redemption.redeemedAt)}
                      </p>
                    </>
                  )}

                  {redemption.status === "released" && (
                    <>
                      <p className="mt-3 text-xs text-slate-500">Released at</p>

                      <p className="text-xs text-slate-300">{formatDate(redemption.releasedAt)}</p>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
