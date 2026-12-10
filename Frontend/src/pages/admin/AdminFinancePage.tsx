import { useState } from "react";

import { RefreshCw } from "lucide-react";

import { useAdminFinance } from "../../hooks/useAdminFinance";

import type { AdminFinanceTab } from "../../hooks/useAdminFinance";

import type { AdminPayoutAction } from "../../hooks/useAdminPayoutAction";

import type { PayoutRequest } from "../../types/finance";

import {
  REVENUE_SOURCE_OPTIONS,
  EARNING_STATUS_OPTIONS,
  PAYOUT_STATUS_OPTIONS,
} from "../../constants/finance";

import FinanceTabs from "../../components/common/finance/FinanceTabs";

import FinanceFilter from "../../components/common/finance/FinanceFilter";

import FinanceContentState from "../../components/common/finance/FinanceContentState";

import FinancePagination from "../../components/common/finance/FinancePagination";

import FinanceEarningsTable from "../../components/common/finance/FinanceEarningsTable";

import PayoutRequestsTable from "../../components/common/finance/PayoutRequestsTable";

import AdminFinanceOverview from "../../components/admin/finance/AdminFinanceOverview";

import AdminPayoutActions from "../../components/admin/finance/AdminPayoutActions";

import AdminPayoutActionModal from "../../components/admin/finance/AdminPayoutActionModal";

import TeacherFinanceFilter from "../../components/admin/finance/TeacherFinanceFilter";

// ============================================
// FINANCE TABS
// ============================================

const FINANCE_TABS: {
  label: string;

  value: AdminFinanceTab;
}[] = [
  {
    label: "Revenue overview",
    value: "revenue",
  },

  {
    label: "Teacher earnings",
    value: "earnings",
  },

  {
    label: "Payout requests",
    value: "payouts",
  },
];

interface SelectedPayoutAction {
  payout: PayoutRequest;

  action: AdminPayoutAction;
}

// ============================================
// ADMIN FINANCE PAGE
// ============================================

export default function AdminFinancePage() {
  const finance = useAdminFinance();

  const [selectedAction, setSelectedAction] = useState<SelectedPayoutAction | null>(null);

  const {
    activeTab,
    setActiveTab,

    summary,
    earnings,
    payouts,

    earningsQuery,
    payoutsQuery,

    setEarningsPage,
    setEarningsSource,
    setEarningsStatus,
    setEarningsTeacher,

    setPayoutsPage,
    setPayoutsStatus,
    setPayoutsTeacher,

    refreshAll,
  } = finance;

  const isRefreshing = summary.isLoading || earnings.isLoading || payouts.isLoading;

  const handlePayoutAction = (payout: PayoutRequest, action: AdminPayoutAction) => {
    setSelectedAction({
      payout,
      action,
    });
  };

  const handlePayoutSuccess = () => {
    setPayoutsStatus(undefined);

    setPayoutsPage(1);

    refreshAll();
  };

  const handleCloseAction = () => {
    setSelectedAction(null);

    payouts.refresh();
  };

  return (
    <div className="space-y-6 p-4 sm:p-6">
      {/* PAGE HEADER */}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Financial management</h1>

          <p className="mt-1 text-sm text-gray-500">
            Monitor platform revenue, teacher earnings and withdrawal requests.
          </p>
        </div>

        <button
          type="button"
          disabled={isRefreshing || selectedAction !== null}
          onClick={refreshAll}
          className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
        >
          <RefreshCw className={`h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {/* FINANCE TABS */}

      <FinanceTabs tabs={FINANCE_TABS} activeTab={activeTab} onTabChange={setActiveTab} />

      {/* ============================================ */}
      {/* REVENUE OVERVIEW */}
      {/* ============================================ */}

      {activeTab === "revenue" && (
        <FinanceContentState
          isLoading={summary.isLoading}

          errorMessage={summary.errorMessage}

          onRetry={summary.refresh}
        >
          {summary.data && <AdminFinanceOverview summary={summary.data} />}
        </FinanceContentState>
      )}

      {/* ============================================ */}
      {/* TEACHER EARNINGS */}
      {/* ============================================ */}

      {activeTab === "earnings" && (
        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
          <div className="space-y-4 p-5">
            <div>
              <h2 className="text-lg font-semibold text-gray-900">Teacher earnings</h2>

              <p className="mt-1 text-sm text-gray-500">
                View recorded revenue distribution across teachers.
              </p>
            </div>

            <div className="flex flex-wrap items-start gap-4">
              <TeacherFinanceFilter value={earningsQuery.teacherId} onChange={setEarningsTeacher} />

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

            emptyDescription="No financial records match the selected filters."

            onRetry={earnings.refresh}
          >
            {earnings.data && (
              <FinanceEarningsTable earnings={earnings.data.earnings} showTeacher />
            )}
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
      {/* PAYOUT REQUESTS */}
      {/* ============================================ */}

      {activeTab === "payouts" && (
        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
          <div className="space-y-4 p-5">
            <div>
              <h2 className="text-lg font-semibold text-gray-900">Payout requests</h2>

              <p className="mt-1 text-sm text-gray-500">
                Review, approve, reject and settle teacher withdrawals.
              </p>
            </div>

            <div className="flex flex-wrap items-start gap-4">
              <TeacherFinanceFilter value={payoutsQuery.teacherId} onChange={setPayoutsTeacher} />

              <FinanceFilter
                label="Payout status"
                value={payoutsQuery.status}
                options={PAYOUT_STATUS_OPTIONS}
                onChange={setPayoutsStatus}
              />
            </div>
          </div>

          <FinanceContentState
            isLoading={payouts.isLoading}

            errorMessage={payouts.errorMessage}

            isEmpty={payouts.data?.payouts.length === 0}

            emptyTitle="No payout requests"

            emptyDescription="No withdrawal requests match the selected filters."

            onRetry={payouts.refresh}
          >
            {payouts.data && (
              <PayoutRequestsTable
                payouts={payouts.data.payouts}

                showTeacher

                renderActions={(payout) => (
                  <AdminPayoutActions
                    payout={payout}

                    onAction={handlePayoutAction}
                  />
                )}
              />
            )}
          </FinanceContentState>

          {payouts.data && (
            <FinancePagination pagination={payouts.data.pagination} onPageChange={setPayoutsPage} />
          )}
        </div>
      )}

      {/* ============================================ */}
      {/* PAYOUT ACTION MODAL */}
      {/* ============================================ */}

      {selectedAction && (
        <AdminPayoutActionModal
          key={`${selectedAction.payout.payoutId}:${selectedAction.action}`}

          payout={selectedAction.payout}

          action={selectedAction.action}

          onClose={handleCloseAction}

          onSuccess={handlePayoutSuccess}
        />
      )}
    </div>
  );
}
