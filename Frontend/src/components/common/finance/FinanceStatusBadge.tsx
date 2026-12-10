import type { EarningStatus, PayoutStatus } from "../../../types/finance";

type FinanceStatus = EarningStatus | PayoutStatus;

interface FinanceStatusBadgeProps {
  status: FinanceStatus;
}

const statusConfig: Record<
  FinanceStatus,
  {
    label: string;
    className: string;
  }
> = {
  pending: {
    label: "Pending",

    className: "bg-amber-100 text-amber-700",
  },

  available: {
    label: "Available",

    className: "bg-emerald-100 text-emerald-700",
  },

  reversed: {
    label: "Reversed",

    className: "bg-red-100 text-red-700",
  },

  approved: {
    label: "Approved",

    className: "bg-blue-100 text-blue-700",
  },

  rejected: {
    label: "Rejected",

    className: "bg-red-100 text-red-700",
  },

  paid: {
    label: "Paid",

    className: "bg-emerald-100 text-emerald-700",
  },
};

export default function FinanceStatusBadge({ status }: FinanceStatusBadgeProps) {
  const config = statusConfig[status] ?? {
    label: status,

    className: "bg-gray-100 text-gray-700",
  };

  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${config.className}`}
    >
      {config.label}
    </span>
  );
}
