import { CheckCircle, XCircle, Banknote } from "lucide-react";

import type { PayoutRequest } from "../../../types/finance";

import type { AdminPayoutAction } from "../../../hooks/useAdminPayoutAction";

interface AdminPayoutActionsProps {
  payout: PayoutRequest;

  onAction: (payout: PayoutRequest, action: AdminPayoutAction) => void;
}

export default function AdminPayoutActions({ payout, onAction }: AdminPayoutActionsProps) {
  if (payout.status === "pending") {
    return (
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onAction(payout, "approve")}
          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
        >
          <CheckCircle className="h-4 w-4" />
          Approve
        </button>

        <button
          type="button"
          onClick={() => onAction(payout, "reject")}
          className="inline-flex items-center gap-1.5 rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-100"
        >
          <XCircle className="h-4 w-4" />
          Reject
        </button>
      </div>
    );
  }

  if (payout.status === "approved") {
    return (
      <button
        type="button"
        onClick={() => onAction(payout, "settle")}
        className="inline-flex items-center gap-1.5 rounded-lg bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100"
      >
        <Banknote className="h-4 w-4" />
        Settle payout
      </button>
    );
  }

  return <span className="text-xs text-gray-400">No actions available</span>;
}
