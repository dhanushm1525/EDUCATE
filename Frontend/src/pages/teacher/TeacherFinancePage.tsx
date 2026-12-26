import { useState } from "react";

import { Wallet, RefreshCw, AlertCircle } from "lucide-react";

import { useTeacherFinance } from "../../hooks/useTeacherFinance";
import { useStudentWallet } from "../../hooks/useStudentWallet";
import { useStudentWalletRecharge } from "../../hooks/useStudentWalletRecharge";

import { useAuthStore } from "../../store/authStore";
import { useToastStore } from "../../store/toastStore";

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

import TeacherFinanceOverview from "../../components/teacher/finance/TeacherFinanceOverview";
import TeacherUnifiedWalletBalance from "../../components/teacher/finance/TeacherUnifiedWalletBalance";
import WithdrawalModal from "../../components/teacher/finance/WithdrawalModal";

import StudentWalletRechargeModal from "../../components/student/wallet/StudentWalletRechargeModal";
import StudentWalletTransactionsTable from "../../components/student/wallet/StudentWalletTransactionsTable";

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
// WALLET HISTORY TYPE
// ============================================

type WalletHistoryType = "earnings" | "purchases";

// ============================================
// FINANCE CONTENT PROPS
// ============================================

interface TeacherFinanceContentProps {
  userId: string;
}

// ============================================
// TEACHER FINANCE CONTENT
// ============================================

function TeacherFinanceContent({ userId }: TeacherFinanceContentProps) {
  const finance = useTeacherFinance();

  const studentWallet = useStudentWallet();

  const [isWithdrawalOpen, setIsWithdrawalOpen] = useState(false);

  const [isRechargeOpen, setIsRechargeOpen] = useState(false);

  const [walletHistoryType, setWalletHistoryType] = useState<WalletHistoryType>("earnings");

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

  // ============================================
  // RECHARGE SUCCESS
  // ============================================

  const handleRechargeSuccess = () => {
    studentWallet.resetTransactionsFilters();

    studentWallet.refreshAll();

    setWalletHistoryType("purchases");

    setActiveTab("wallet");

    setIsRechargeOpen(false);

    useToastStore.getState().addToast("Wallet recharge completed successfully.", "success");
  };

  // ============================================
  // RECHARGE HOOK
  // ============================================

  const recharge = useStudentWalletRecharge({
    userId,
    onSuccess: handleRechargeSuccess,
  });

  // ============================================
  // BALANCE AND ACTION STATES
  // ============================================

  const availableBalance = wallet.data?.availableBalance ?? 0;

  const canWithdraw =
    !wallet.isLoading &&
    !wallet.errorMessage &&
    Number.isSafeInteger(availableBalance) &&
    availableBalance > 0 &&
    !isRechargeOpen &&
    !recharge.isBusy;

  const canRecharge =
    !studentWallet.wallet.isLoading &&
    !studentWallet.wallet.errorMessage &&
    Boolean(studentWallet.wallet.data) &&
    !isWithdrawalOpen &&
    !recharge.isBusy;

  const isRefreshing =
    summary.isLoading ||
    wallet.isLoading ||
    earnings.isLoading ||
    transactions.isLoading ||
    payouts.isLoading ||
    studentWallet.wallet.isLoading ||
    studentWallet.transactions.isLoading;

  // ============================================
  // REFRESH ALL FINANCIAL DATA
  // ============================================

  const handleRefreshAll = () => {
    refreshAll();

    studentWallet.refreshAll();
  };

  // ============================================
  // WITHDRAWAL SUCCESS
  // ============================================

  const handleWithdrawalSuccess = () => {
    setPayoutsStatus(undefined);

    setPayoutsPage(1);

    setActiveTab("payouts");

    handleRefreshAll();
  };

  // ============================================
  // OPEN WITHDRAWAL MODAL
  // ============================================

  const handleOpenWithdrawal = () => {
    if (!canWithdraw) {
      return;
    }

    setIsWithdrawalOpen(true);
  };

  // ============================================
  // OPEN RECHARGE MODAL
  // ============================================

  const handleOpenRecharge = () => {
    if (!canRecharge) {
      return;
    }

    setIsRechargeOpen(true);
  };

  return (
    <div className="space-y-6 p-4 sm:p-6">
      {/* ============================================ */}
      {/* PAGE HEADER */}
      {/* ============================================ */}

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
            disabled={isRefreshing || isWithdrawalOpen || isRechargeOpen || recharge.isBusy}
            onClick={handleRefreshAll}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`} />
            Refresh
          </button>

          {activeTab !== "wallet" && (
            <button
              type="button"
              onClick={() => setActiveTab("wallet")}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
            >
              <Wallet className="h-4 w-4" />
              My Wallet
            </button>
          )}
        </div>
      </div>

      {/* ============================================ */}
      {/* PENDING RECHARGE NOTICE */}
      {/* ============================================ */}

      {recharge.hasPendingRecharge && !isRechargeOpen && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-amber-200 bg-amber-50 p-4">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />

            <div>
              <p className="text-sm font-semibold text-amber-900">Pending wallet recharge</p>

              <p className="mt-1 text-sm text-amber-700">
                You have an unfinished recharge request. Continue the existing request to check its
                payment status.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={recharge.isBusy || isWithdrawalOpen}
            onClick={() => {
              setActiveTab("wallet");

              setIsRechargeOpen(true);
            }}
            className="rounded-lg border border-amber-300 bg-white px-4 py-2 text-sm font-semibold text-amber-800 hover:bg-amber-100 disabled:opacity-50"
          >
            Continue recharge
          </button>
        </div>
      )}

      {/* ============================================ */}
      {/* FINANCE TABS */}
      {/* ============================================ */}

      <FinanceTabs tabs={FINANCE_TABS} activeTab={activeTab} onTabChange={setActiveTab} />

      {/* ============================================ */}
      {/* OVERVIEW TAB */}
      {/* ============================================ */}

      {activeTab === "overview" && (
        <FinanceContentState
          isLoading={summary.isLoading || wallet.isLoading}
          errorMessage={summary.errorMessage || wallet.errorMessage}
          onRetry={handleRefreshAll}
        >
          {summary.data && wallet.data && (
            <TeacherFinanceOverview summary={summary.data} wallet={wallet.data} />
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
            emptyDescription="Your earnings will appear here when learners purchase your courses or live sessions."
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
      {/* UNIFIED WALLET TAB */}
      {/* ============================================ */}

      {activeTab === "wallet" && (
        <div className="space-y-6">
          {/* UNIFIED WALLET BALANCE */}

          <FinanceContentState
            isLoading={wallet.isLoading || studentWallet.wallet.isLoading}
            errorMessage={wallet.errorMessage || studentWallet.wallet.errorMessage}
            onRetry={handleRefreshAll}
          >
            {wallet.data && studentWallet.wallet.data && (
              <TeacherUnifiedWalletBalance
                earningsWallet={wallet.data}
                learnerWallet={studentWallet.wallet.data}
                onRecharge={handleOpenRecharge}
                onWithdraw={handleOpenWithdrawal}
                isRechargeDisabled={!canRecharge}
                isWithdrawalDisabled={!canWithdraw}
              />
            )}
          </FinanceContentState>

          {/* ============================================ */}
          {/* WALLET TRANSACTION HISTORY FILTER */}
          {/* ============================================ */}

          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h2 className="text-lg font-semibold text-gray-900">Transaction history</h2>

              <div className="inline-flex flex-wrap gap-1 rounded-xl border border-gray-200 bg-gray-100 p-1">
                <button
                  type="button"
                  aria-pressed={walletHistoryType === "earnings"}
                  onClick={() => setWalletHistoryType("earnings")}
                  className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
                    walletHistoryType === "earnings"
                      ? "bg-white text-blue-600 shadow-sm"
                      : "text-gray-600 hover:text-gray-900"
                  }`}
                >
                  Earnings &amp; withdrawals
                </button>

                <button
                  type="button"
                  aria-pressed={walletHistoryType === "purchases"}
                  onClick={() => setWalletHistoryType("purchases")}
                  className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
                    walletHistoryType === "purchases"
                      ? "bg-white text-blue-600 shadow-sm"
                      : "text-gray-600 hover:text-gray-900"
                  }`}
                >
                  Recharges &amp; purchases
                </button>
              </div>
            </div>

            {/* ============================================ */}
            {/* EARNINGS TRANSACTIONS */}
            {/* ============================================ */}

            {walletHistoryType === "earnings" && (
              <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
                <div className="flex flex-wrap items-end justify-between gap-4 p-5">
                  <div>
                    <h3 className="font-semibold text-gray-900">Earnings transactions</h3>

                    <p className="mt-1 text-sm text-gray-500">
                      Earnings, releases, reversals and withdrawals.
                    </p>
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
                  emptyTitle="No transactions"
                  emptyDescription="Your earnings and withdrawal transactions will appear here."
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
            )}

            {/* ============================================ */}
            {/* RECHARGE AND PURCHASE TRANSACTIONS */}
            {/* ============================================ */}

            {walletHistoryType === "purchases" && (
              <StudentWalletTransactionsTable
                result={studentWallet.transactions.data}
                isLoading={studentWallet.transactions.isLoading}
                errorMessage={studentWallet.transactions.errorMessage}
                selectedType={studentWallet.transactionsQuery.type}
                onTypeChange={studentWallet.setTransactionsType}
                onPageChange={studentWallet.setTransactionsPage}
                onRetry={studentWallet.transactions.refresh}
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
            <FinancePagination pagination={payouts.data.pagination} onPageChange={setPayoutsPage} />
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

      {/* ============================================ */}
      {/* RECHARGE MODAL */}
      {/* ============================================ */}

      {isRechargeOpen && (
        <StudentWalletRechargeModal
          recharge={recharge}
          onClose={() => {
            if (!recharge.isBusy) {
              setIsRechargeOpen(false);
            }
          }}
        />
      )}
    </div>
  );
}

// ============================================
// TEACHER FINANCE PAGE
// ============================================

export default function TeacherFinancePage() {
  const user = useAuthStore((state) => state.user);

  if (!user) {
    return null;
  }

  return <TeacherFinanceContent key={user.id} userId={user.id} />;
}
