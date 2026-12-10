import type { FinanceSummary } from "../../../types/finance";

import { formatMoney } from "../../../utils/finance";

interface RevenueBreakdownProps {
  summary: FinanceSummary;
}

export default function RevenueBreakdown({ summary }: RevenueBreakdownProps) {
  const teacherPercentage =
    summary.grossRevenue > 0 ? (summary.totalTeacherEarnings / summary.grossRevenue) * 100 : 0;

  const commissionPercentage =
    summary.grossRevenue > 0 ? (summary.totalCommission / summary.grossRevenue) * 100 : 0;

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-gray-900">Revenue breakdown</h2>

      <p className="mt-1 text-sm text-gray-500">Distribution of recorded revenue</p>

      <div className="mt-6">
        <p className="text-sm text-gray-500">Gross revenue</p>

        <p className="mt-1 text-3xl font-bold text-gray-900">{formatMoney(summary.grossRevenue)}</p>
      </div>

      <div
        role="img"
        aria-label={`Teacher earnings ${teacherPercentage.toFixed(1)} percent, platform commission ${commissionPercentage.toFixed(1)} percent`}
        className="mt-6 flex h-4 overflow-hidden rounded-full bg-gray-100"
      >
        <div
          className="bg-blue-600"

          style={{
            width: `${teacherPercentage}%`,
          }}
        />

        <div
          className="bg-emerald-500"

          style={{
            width: `${commissionPercentage}%`,
          }}
        />
      </div>

      <div className="mt-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-sm bg-blue-600" />

            <span className="text-sm text-gray-600">Teacher earnings</span>
          </div>

          <div className="text-right">
            <p className="font-semibold text-gray-900">
              {formatMoney(summary.totalTeacherEarnings)}
            </p>

            <p className="text-xs text-gray-500">{teacherPercentage.toFixed(1)}%</p>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-sm bg-emerald-500" />

            <span className="text-sm text-gray-600">Platform commission</span>
          </div>

          <div className="text-right">
            <p className="font-semibold text-gray-900">{formatMoney(summary.totalCommission)}</p>

            <p className="text-xs text-gray-500">{commissionPercentage.toFixed(1)}%</p>
          </div>
        </div>
      </div>

      <div className="mt-6 flex items-center justify-between border-t border-gray-200 pt-4">
        <span className="text-sm text-gray-500">Total sales</span>

        <span className="font-semibold text-gray-900">{summary.totalSales}</span>
      </div>
    </div>
  );
}
