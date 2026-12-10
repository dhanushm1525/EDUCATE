import { IndianRupee, Wallet, Lock, Clock, ArrowUpRight, ShoppingBag } from "lucide-react";

import type { FinanceSummary, Wallet as WalletData } from "../../../types/finance";

import { formatMoney } from "../../../utils/finance";

import FinanceStatCard from "../../common/finance/FinanceStatCard";

import RevenueBreakdown from "../../common/finance/RevenueBreakdown";

interface TeacherFinanceOverviewProps {
  summary: FinanceSummary;

  wallet: WalletData;
}

export default function TeacherFinanceOverview({ summary, wallet }: TeacherFinanceOverviewProps) {
  return (
    <div className="space-y-6">
      {/* FINANCIAL STATISTICS */}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <FinanceStatCard
          label="Total earnings"

          value={formatMoney(summary.totalTeacherEarnings)}

          icon={IndianRupee}

          description="Your share of recorded revenue"

          variant="blue"
        />

        <FinanceStatCard
          label="Available balance"

          value={formatMoney(wallet.availableBalance)}

          icon={Wallet}

          description="Available for withdrawal"

          variant="green"
        />

        <FinanceStatCard
          label="Pending balance"

          value={formatMoney(wallet.pendingBalance)}

          icon={Clock}

          description="Earnings awaiting release"

          variant="amber"
        />

        <FinanceStatCard
          label="Reserved balance"

          value={formatMoney(wallet.reservedBalance)}

          icon={Lock}

          description="Funds reserved for withdrawals"

          variant="amber"
        />

        <FinanceStatCard
          label="Total withdrawn"

          value={formatMoney(wallet.totalWithdrawn)}

          icon={ArrowUpRight}

          description="Successfully settled withdrawals"

          variant="slate"
        />

        <FinanceStatCard
          label="Total sales"

          value={summary.totalSales}

          icon={ShoppingBag}

          description="Recorded paid purchases"

          variant="blue"
        />
      </div>

      {/* REVENUE DISTRIBUTION */}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <RevenueBreakdown summary={summary} />

        {/* WALLET ACCOUNTING SUMMARY */}

        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-gray-900">Wallet summary</h2>

          <p className="mt-1 text-sm text-gray-500">Lifetime wallet accounting</p>

          <div className="mt-6 space-y-5">
            <div className="flex justify-between gap-3">
              <span className="text-sm text-gray-600">Lifetime credited earnings</span>

              <span className="font-semibold text-gray-900">{formatMoney(wallet.totalEarned)}</span>
            </div>

            <div className="flex justify-between gap-3">
              <span className="text-sm text-gray-600">Reversed earnings</span>

              <span className="font-semibold text-red-600">
                {formatMoney(wallet.totalReversed)}
              </span>
            </div>

            <div className="flex justify-between gap-3">
              <span className="text-sm text-gray-600">Completed withdrawals</span>

              <span className="font-semibold text-gray-900">
                {formatMoney(wallet.totalWithdrawn)}
              </span>
            </div>

            <div className="flex justify-between gap-3 border-t border-gray-200 pt-4">
              <span className="font-medium text-gray-700">Total wallet balance</span>

              <span className="text-xl font-bold text-emerald-600">
                {formatMoney(
                  wallet.availableBalance + wallet.pendingBalance + wallet.reservedBalance,
                )}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
