import type { ReactNode } from "react";

import type { PayoutRequest } from "../../../types/finance";

import { formatMoney, formatFinanceDate } from "../../../utils/finance";

import FinanceStatusBadge from "./FinanceStatusBadge";

interface PayoutRequestsTableProps {
  payouts: PayoutRequest[];

  showTeacher?: boolean;

  renderActions?: (payout: PayoutRequest) => ReactNode;
}

export default function PayoutRequestsTable({
  payouts,
  showTeacher = false,
  renderActions,
}: PayoutRequestsTableProps) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full whitespace-nowrap text-left text-sm">
        <thead className="border-b border-gray-200 bg-gray-50 text-xs uppercase text-gray-500">
          <tr>
            <th className="px-4 py-4">Request ID</th>

            {showTeacher && <th className="px-4 py-4">Teacher</th>}

            <th className="px-4 py-4">Amount</th>

            <th className="px-4 py-4">Status</th>

            <th className="px-4 py-4">Requested on</th>

            <th className="px-4 py-4">Details</th>

            {renderActions && <th className="px-4 py-4">Actions</th>}
          </tr>
        </thead>

        <tbody className="divide-y divide-gray-100">
          {payouts.map((payout) => (
            <tr
              key={payout.payoutId}

              className="hover:bg-gray-50"
            >
              <td title={payout.payoutId} className="px-4 py-4 font-medium text-gray-900">
                #{payout.payoutId.slice(-8).toUpperCase()}
              </td>

              {showTeacher && (
                <td title={payout.teacherId} className="px-4 py-4 text-gray-600">
                  {payout.teacherId.slice(-8)}
                </td>
              )}

              <td className="px-4 py-4 font-semibold text-gray-900">
                {formatMoney(payout.amount)}
              </td>

              <td className="px-4 py-4">
                <FinanceStatusBadge status={payout.status} />
              </td>

              <td className="px-4 py-4 text-gray-500">{formatFinanceDate(payout.createdAt)}</td>

              <td className="px-4 py-4">
                {payout.status === "pending" && (
                  <p className="text-xs text-gray-500">Awaiting admin review</p>
                )}

                {payout.status === "approved" && (
                  <div>
                    <p className="text-xs font-medium text-blue-600">Awaiting settlement</p>

                    <p className="mt-1 text-xs text-gray-500">
                      {formatFinanceDate(payout.reviewedAt)}
                    </p>
                  </div>
                )}

                {payout.status === "rejected" && (
                  <div className="max-w-xs whitespace-normal">
                    <p className="text-xs font-medium text-red-600">
                      {payout.rejectionReason || "Request rejected"}
                    </p>

                    <p className="mt-1 text-xs text-gray-500">
                      {formatFinanceDate(payout.reviewedAt)}
                    </p>
                  </div>
                )}

                {payout.status === "paid" && (
                  <div>
                    <p className="text-xs font-medium text-emerald-600">Transfer completed</p>

                    <p className="mt-1 max-w-xs break-all whitespace-normal text-xs text-gray-500">
                      Ref: {payout.settlementReference || "—"}
                    </p>

                    <p className="mt-1 text-xs text-gray-500">
                      {formatFinanceDate(payout.settledAt)}
                    </p>
                  </div>
                )}
              </td>

              {renderActions && <td className="px-4 py-4">{renderActions(payout)}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
