import { useState } from "react";

import { Wallet, RefreshCw } from "lucide-react";

import { useTeacherFinance } from "../../hooks/useTeacherFinance";

import type { TeacherFinanceTab } from "../../hooks/useTeacherFinance";

import {
  REVENUE_SOURCE_OPTIONS,
  EARNING_STATUS_OPTIONS,
  WALLET_TRANSACTION_OPTIONS,
  PAYOUT_STATUS_OPTIONS,
} from "../../constants/finance";

import FinanceTabs from "../../components/common/finance/FinanceTabs";

import FinanceFilter from "../../components/common/finance/FinanceFilter";

import FinanceContentState from "../../components/common/finance/FinanceContentState";

import FinancePagination from "../../components/common/finance/FinancePagination";

import FinanceEarningsTable from "../../components/common/finance/FinanceEarningsTable";

import WalletTransactionsTable from "../../components/common/finance/WalletTransactionsTable";

import PayoutRequestsTable from "../../components/common/finance/PayoutRequestsTable";

import FinanceStatCard from "../../components/common/finance/FinanceStatCard";

import TeacherFinanceOverview from "../../components/teacher/finance/TeacherFinanceOverview";

import WithdrawalModal from "../../components/teacher/finance/WithdrawalModal";

import { formatMoney } from "../../utils/finance";

// ============================================
// FINANCE TABS
// ============================================

const FINANCE_TABS: {
  label: string;

  value: TeacherFinanceTab;
}[] = [
  {
    label: "Overview",
    value: "overview",
  },

  {
    label: "Earnings",
    value: "earnings",
  },

  {
    label: "Wallet",
    value: "wallet",
  },

  {
    label: "Payouts",
    value: "payouts",
  },
];

// ============================================
// TEACHER FINANCE PAGE
// ============================================

export default function TeacherFinancePage() {
  const finance = useTeacherFinance();

  const [isWithdrawalOpen, setIsWithdrawalOpen] = useState(false);

  const {
    activeTab,
    setActiveTab,

    summary,
    wallet,
    earnings,
    transactions,
    payouts,

    earningsQuery,
    transactionsQuery,
    payoutsQuery,

    setEarningsPage,
    setEarningsSource,
    setEarningsStatus,

    setTransactionsPage,
    setTransactionsType,

    setPayoutsPage,
    setPayoutsStatus,

    refreshAll,
  } = finance;

  const availableBalance = wallet.data?.availableBalance ?? 0;

  const canWithdraw = !wallet.isLoading && !wallet.errorMessage && availableBalance > 0;

  const isRefreshing =
    summary.isLoading ||
    wallet.isLoading ||
    earnings.isLoading ||
    transactions.isLoading ||
    payouts.isLoading;

  // ============================================
  // WITHDRAWAL SUCCESS
  // ============================================

  const handleWithdrawalSuccess = () => {
    setPayoutsStatus(undefined);

    setPayoutsPage(1);

    setActiveTab("payouts");

    refreshAll();
  };

  return (
    <div className="space-y-6 p-4 sm:p-6">
      {/* PAGE HEADER */}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">My Finance</h1>

          <p className="mt-1 text-sm text-gray-500">
            Manage your earnings, wallet and withdrawals.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"

            disabled={isRefreshing || isWithdrawalOpen}

            onClick={refreshAll}

            className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`} />
            Refresh
          </button>

          <button
            type="button"

            disabled={!canWithdraw}

            onClick={() => setIsWithdrawalOpen(true)}

            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Wallet className="h-4 w-4" />
            Request withdrawal
          </button>
        </div>
      </div>

      {/* FINANCE TABS */}

      <FinanceTabs
        tabs={FINANCE_TABS}

        activeTab={activeTab}

        onTabChange={setActiveTab}
      />

      {/* ============================================ */}
      {/* OVERVIEW TAB */}
      {/* ============================================ */}

      {activeTab === "overview" && (
        <FinanceContentState
          isLoading={summary.isLoading || wallet.isLoading}

          errorMessage={summary.errorMessage || wallet.errorMessage}

          onRetry={refreshAll}
        >
          {summary.data && wallet.data && (
            <TeacherFinanceOverview
              summary={summary.data}

              wallet={wallet.data}
            />
          )}
        </FinanceContentState>
      )}

      {/* ============================================ */}
      {/* EARNINGS TAB */}
      {/* ============================================ */}

      {activeTab === "earnings" && (
        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-end justify-between gap-4 p-5">
            <div>
              <h2 className="text-lg font-semibold text-gray-900">Earnings history</h2>

              <p className="mt-1 text-sm text-gray-500">
                Track revenue and your earnings from purchases.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <FinanceFilter
                label="Revenue source"

                value={earningsQuery.sourceType}

                options={REVENUE_SOURCE_OPTIONS}

                onChange={setEarningsSource}
              />

              <FinanceFilter
                label="Status"

                value={earningsQuery.status}

                options={EARNING_STATUS_OPTIONS}

                onChange={setEarningsStatus}
              />
            </div>
          </div>

          <FinanceContentState
            isLoading={earnings.isLoading}

            errorMessage={earnings.errorMessage}

            isEmpty={earnings.data?.earnings.length === 0}

            emptyTitle="No earnings found"

            emptyDescription="Your earnings will appear here when learners purchase your courses."

            onRetry={earnings.refresh}
          >
            {earnings.data && <FinanceEarningsTable earnings={earnings.data.earnings} />}
          </FinanceContentState>

          {earnings.data && (
            <FinancePagination
              pagination={earnings.data.pagination}

              onPageChange={setEarningsPage}
            />
          )}
        </div>
      )}

      {/* ============================================ */}
      {/* WALLET TAB */}
      {/* ============================================ */}

      {activeTab === "wallet" && (
        <div className="space-y-6">
          <FinanceContentState
            isLoading={wallet.isLoading}

            errorMessage={wallet.errorMessage}

            onRetry={wallet.refresh}
          >
            {wallet.data && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <FinanceStatCard
                  label="Available"

                  value={formatMoney(wallet.data.availableBalance)}

                  icon={Wallet}

                  variant="green"
                />

                <FinanceStatCard
                  label="Pending"

                  value={formatMoney(wallet.data.pendingBalance)}

                  icon={Wallet}

                  variant="amber"
                />

                <FinanceStatCard
                  label="Reserved"

                  value={formatMoney(wallet.data.reservedBalance)}

                  icon={Wallet}

                  variant="amber"
                />

                <FinanceStatCard
                  label="Withdrawn"

                  value={formatMoney(wallet.data.totalWithdrawn)}

                  icon={Wallet}

                  variant="slate"
                />
              </div>
            )}
          </FinanceContentState>

          <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
            <div className="flex flex-wrap items-end justify-between gap-4 p-5">
              <div>
                <h2 className="text-lg font-semibold text-gray-900">Wallet transactions</h2>

                <p className="mt-1 text-sm text-gray-500">View all movements in your wallet.</p>
              </div>

              <FinanceFilter
                label="Transaction type"

                value={transactionsQuery.type}

                options={WALLET_TRANSACTION_OPTIONS}

                onChange={setTransactionsType}
              />
            </div>

            <FinanceContentState
              isLoading={transactions.isLoading}

              errorMessage={transactions.errorMessage}

              isEmpty={transactions.data?.transactions.length === 0}

              emptyTitle="No wallet transactions"

              emptyDescription="Your wallet activity will appear here."

              onRetry={transactions.refresh}
            >
              {transactions.data && (
                <WalletTransactionsTable transactions={transactions.data.transactions} />
              )}
            </FinanceContentState>

            {transactions.data && (
              <FinancePagination
                pagination={transactions.data.pagination}

                onPageChange={setTransactionsPage}
              />
            )}
          </div>
        </div>
      )}

      {/* ============================================ */}
      {/* PAYOUTS TAB */}
      {/* ============================================ */}

      {activeTab === "payouts" && (
        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-end justify-between gap-4 p-5">
            <div>
              <h2 className="text-lg font-semibold text-gray-900">Withdrawal history</h2>

              <p className="mt-1 text-sm text-gray-500">
                Track the status of your payout requests.
              </p>
            </div>

            <FinanceFilter
              label="Payout status"

              value={payoutsQuery.status}

              options={PAYOUT_STATUS_OPTIONS}

              onChange={setPayoutsStatus}
            />
          </div>

          <FinanceContentState
            isLoading={payouts.isLoading}

            errorMessage={payouts.errorMessage}

            isEmpty={payouts.data?.payouts.length === 0}

            emptyTitle="No withdrawal requests"

            emptyDescription="Your withdrawal requests will appear here."

            onRetry={payouts.refresh}
          >
            {payouts.data && <PayoutRequestsTable payouts={payouts.data.payouts} />}
          </FinanceContentState>

          {payouts.data && (
            <FinancePagination
              pagination={payouts.data.pagination}

              onPageChange={setPayoutsPage}
            />
          )}
        </div>
      )}

      {/* ============================================ */}
      {/* WITHDRAWAL MODAL */}
      {/* ============================================ */}

      {isWithdrawalOpen && (
        <WithdrawalModal
          availableBalance={availableBalance}

          onClose={() => setIsWithdrawalOpen(false)}

          onSuccess={handleWithdrawalSuccess}
        />
      )}
    </div>
  );
}
