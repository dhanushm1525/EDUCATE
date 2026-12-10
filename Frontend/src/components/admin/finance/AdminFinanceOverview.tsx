import { IndianRupee, TrendingUp, Wallet, ShoppingBag, Clock, CheckCircle } from "lucide-react";

import type { FinanceSummary } from "../../../types/finance";

import { formatMoney } from "../../../utils/finance";

import FinanceStatCard from "../../common/finance/FinanceStatCard";

import RevenueBreakdown from "../../common/finance/RevenueBreakdown";

interface AdminFinanceOverviewProps {
  summary: FinanceSummary;
}

export default function AdminFinanceOverview({ summary }: AdminFinanceOverviewProps) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <FinanceStatCard
          label="Gross revenue"
          value={formatMoney(summary.grossRevenue)}
          icon={IndianRupee}
          description="Recorded revenue after discounts"
          variant="blue"
        />

        <FinanceStatCard
          label="Platform commission"
          value={formatMoney(summary.totalCommission)}
          icon={TrendingUp}
          description="Platform's recorded commission"
          variant="green"
        />

        <FinanceStatCard
          label="Teacher earnings"
          value={formatMoney(summary.totalTeacherEarnings)}
          icon={Wallet}
          description="Combined teacher revenue share"
          variant="blue"
        />

        <FinanceStatCard
          label="Total sales"
          value={summary.totalSales}
          icon={ShoppingBag}
          description="Recorded paid purchases"
          variant="slate"
        />

        <FinanceStatCard
          label="Pending earnings"
          value={formatMoney(summary.pendingEarnings)}
          icon={Clock}
          description="Earnings awaiting release"
          variant="amber"
        />

        <FinanceStatCard
          label="Released earnings"
          value={formatMoney(summary.availableEarnings)}
          icon={CheckCircle}
          description="Earnings released to teacher wallets"
          variant="green"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <RevenueBreakdown summary={summary} />

        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-gray-900">Commission policy</h2>

          <p className="mt-1 text-sm text-gray-500">Fixed revenue distribution</p>

          <div className="mt-6 grid grid-cols-2 gap-4">
            <div className="rounded-xl bg-blue-50 p-5">
              <p className="text-sm text-blue-700">Teacher share</p>

              <p className="mt-2 text-3xl font-bold text-blue-800">80%</p>
            </div>

            <div className="rounded-xl bg-emerald-50 p-5">
              <p className="text-sm text-emerald-700">Platform share</p>

              <p className="mt-2 text-3xl font-bold text-emerald-800">20%</p>
            </div>
          </div>

          <div className="mt-6 space-y-3 text-sm leading-relaxed text-gray-600">
            <p>
              Commission is calculated on the actual purchase amount after applicable discounts.
            </p>

            <p>
              Course earnings are released to teacher wallets after successful payment verification.
            </p>

            <p>Withdrawal requests do not incur additional platform commission.</p>

            <p>
              Recorded commission is not the same as net profit. Payment gateway fees, taxes and
              other expenses are not deducted here.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
