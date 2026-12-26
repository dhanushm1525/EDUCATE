import { IndianRupee, Wallet, Lock, Clock, ArrowUpRight, ShoppingBag } from "lucide-react";

import type { FinanceSummary, Wallet as WalletData } from "../../../types/finance";

import { formatMoney } from "../../../utils/finance";

import FinanceStatCard from "../../common/finance/FinanceStatCard";

import RevenueBreakdown from "../../common/finance/RevenueBreakdown";

// ============================================
// COMPONENT PROPS
// ============================================

interface TeacherFinanceOverviewProps {
  summary: FinanceSummary;

  wallet: WalletData;
}

// ============================================
// TEACHER FINANCE OVERVIEW
// ============================================

export default function TeacherFinanceOverview({ summary, wallet }: TeacherFinanceOverviewProps) {
  // ============================================
  // EARNINGS BALANCE
  // ============================================

  const totalHeldEarnings =
    wallet.availableBalance + wallet.pendingBalance + wallet.reservedBalance;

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
          label="Available earnings"
          value={formatMoney(wallet.availableBalance)}
          icon={Wallet}
          description="Available for purchases or withdrawal"
          variant="green"
        />

        <FinanceStatCard
          label="Pending earnings"
          value={formatMoney(wallet.pendingBalance)}
          icon={Clock}
          description="Earnings awaiting release"
          variant="amber"
        />

        <FinanceStatCard
          label="Reserved earnings"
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

        {/* EARNINGS ACCOUNTING SUMMARY */}

        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-gray-900">Earnings summary</h2>

          <p className="mt-1 text-sm text-gray-500">Accounting for your teaching earnings</p>

          <div className="mt-6 space-y-5">
            {/* LIFETIME EARNINGS */}

            <div className="flex justify-between gap-3">
              <span className="text-sm text-gray-600">Lifetime credited earnings</span>

              <span className="font-semibold text-gray-900">{formatMoney(wallet.totalEarned)}</span>
            </div>

            {/* REVERSED EARNINGS */}

            <div className="flex justify-between gap-3">
              <span className="text-sm text-gray-600">Reversed earnings</span>

              <span className="font-semibold text-red-600">
                {formatMoney(wallet.totalReversed)}
              </span>
            </div>

            {/* COMPLETED WITHDRAWALS */}

            <div className="flex justify-between gap-3">
              <span className="text-sm text-gray-600">Completed withdrawals</span>

              <span className="font-semibold text-gray-900">
                {formatMoney(wallet.totalWithdrawn)}
              </span>
            </div>

            {/* PLATFORM PURCHASES */}

            <div className="flex justify-between gap-3">
              <div>
                <p className="text-sm text-gray-600">Spent from earnings</p>

                <p className="mt-1 text-xs text-gray-400">Platform purchases</p>
              </div>

              <span className="font-semibold text-gray-900">{formatMoney(wallet.totalSpent)}</span>
            </div>

            {/* AVAILABLE EARNINGS */}

            <div className="flex justify-between gap-3 border-t border-gray-200 pt-4">
              <span className="text-sm text-gray-600">Available earnings</span>

              <span className="font-semibold text-emerald-600">
                {formatMoney(wallet.availableBalance)}
              </span>
            </div>

            {/* PENDING EARNINGS */}

            <div className="flex justify-between gap-3">
              <span className="text-sm text-gray-600">Pending earnings</span>

              <span className="font-semibold text-amber-600">
                {formatMoney(wallet.pendingBalance)}
              </span>
            </div>

            {/* RESERVED EARNINGS */}

            <div className="flex justify-between gap-3">
              <span className="text-sm text-gray-600">Reserved earnings</span>

              <span className="font-semibold text-gray-900">
                {formatMoney(wallet.reservedBalance)}
              </span>
            </div>

            {/* TOTAL HELD EARNINGS */}

            <div className="flex justify-between gap-3 border-t border-gray-200 pt-4">
              <span className="font-medium text-gray-700">Total held earnings</span>

              <span className="text-xl font-bold text-emerald-600">
                {formatMoney(totalHeldEarnings)}
              </span>
            </div>

            {/* WALLET INFORMATION */}

            <div className="rounded-lg bg-gray-50 p-3">
              <p className="text-xs leading-relaxed text-gray-500">
                Recharge and refund balances are not considered teaching earnings. Spending from
                those balances is not included in the earnings summary. View the Wallet tab to
                manage your combined available balance.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
