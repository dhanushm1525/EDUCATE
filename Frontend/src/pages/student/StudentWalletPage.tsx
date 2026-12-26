import { useState } from "react";

import { Wallet, RefreshCw, AlertCircle } from "lucide-react";

import { StudentNavbar } from "../../components/student/StudentNavbar";

import TeacherLayout from "../../components/teacher/layout/TeacherLayout";

import FinanceContentState from "../../components/common/finance/FinanceContentState";

import StudentWalletBalanceCard from "../../components/student/wallet/StudentWalletBalanceCard";

import StudentWalletSummary from "../../components/student/wallet/StudentWalletSummary";

import StudentWalletTransactionsTable from "../../components/student/wallet/StudentWalletTransactionsTable";

import StudentWalletRechargeModal from "../../components/student/wallet/StudentWalletRechargeModal";

import { useStudentWallet } from "../../hooks/useStudentWallet";

import { useStudentWalletRecharge } from "../../hooks/useStudentWalletRecharge";

import { useAuthStore } from "../../store/authStore";

import { useToastStore } from "../../store/toastStore";

import { formatMoney } from "../../utils/finance";

// ============================================
// PAGE PROPS
// ============================================

interface StudentWalletPageProps {
  role: "student" | "teacher";
}

interface StudentWalletContentProps {
  userId: string;

  role: "student" | "teacher";
}

// ============================================
// STUDENT WALLET CONTENT
// ============================================

function StudentWalletContent({
  userId,

  role,
}: StudentWalletContentProps) {
  // ============================================
  // WALLET STATE
  // ============================================

  const {
    wallet,

    transactions,

    transactionsQuery,

    setTransactionsPage,

    setTransactionsType,

    resetTransactionsFilters,

    refreshAll,
  } = useStudentWallet();

  // ============================================
  // RECHARGE MODAL STATE
  // ============================================

  const [isRechargeOpen, setIsRechargeOpen] = useState(false);

  // ============================================
  // HANDLE SUCCESSFUL RECHARGE
  // ============================================

  const handleRechargeSuccess = (): void => {
    resetTransactionsFilters();

    refreshAll();

    setIsRechargeOpen(false);

    useToastStore.getState().addToast(
      "Wallet recharged successfully",

      "success",
    );
  };

  // ============================================
  // RECHARGE HOOK
  // ============================================

  const recharge = useStudentWalletRecharge({
    userId,

    onSuccess: handleRechargeSuccess,
  });

  const isRefreshing = wallet.isLoading || transactions.isLoading;

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      {/* PAGE HEADER */}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600">
            <Wallet className="h-6 w-6" />
          </div>

          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              {role === "teacher" ? "Learning Wallet" : "My Wallet"}
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              Manage your wallet balance and transactions.
            </p>
          </div>
        </div>

        {/* REFRESH WALLET */}

        <button
          type="button"
          disabled={isRefreshing || recharge.isBusy}
          onClick={refreshAll}
          className="
            inline-flex items-center gap-2
            rounded-lg border border-slate-200
            bg-white px-4 py-2.5 text-sm
            font-medium text-slate-700
            transition hover:bg-slate-50
            disabled:opacity-50
          "
        >
          <RefreshCw className={`h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {/* SEPARATE TEACHER LEARNING WALLET */}

      {role === "teacher" && (
        <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-700">
          This learning wallet is separate from your teacher earnings and withdrawal balance.
        </div>
      )}

      {/* PENDING RECHARGE BANNER */}

      {recharge.hasPendingRecharge && !isRechargeOpen && (
        <div className="flex flex-col gap-4 rounded-xl border border-amber-200 bg-amber-50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />

            <div>
              <p className="text-sm font-semibold text-amber-900">
                {recharge.isPaymentSubmitted
                  ? "Payment verification pending"
                  : "Incomplete recharge"}
              </p>

              <p className="mt-1 text-xs text-amber-800">
                Your recharge request for {formatMoney(recharge.pendingAmount ?? 0)} is still
                available.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={recharge.isBusy}
            onClick={() => setIsRechargeOpen(true)}
            className="
                rounded-lg border border-amber-300
                bg-white px-4 py-2 text-sm
                font-medium text-amber-800
                hover:bg-amber-100
                disabled:opacity-50
              "
          >
            {recharge.isPaymentSubmitted ? "Check status" : "Resume recharge"}
          </button>
        </div>
      )}

      {/* WALLET OVERVIEW */}

      <FinanceContentState
        isLoading={wallet.isLoading}
        errorMessage={wallet.errorMessage}
        onRetry={wallet.refresh}
      >
        {wallet.data && (
          <div className="space-y-6">
            <StudentWalletBalanceCard
              wallet={wallet.data}
              onRecharge={() => setIsRechargeOpen(true)}
              isRechargeDisabled={recharge.isBusy}
            />

            <StudentWalletSummary wallet={wallet.data} />
          </div>
        )}
      </FinanceContentState>

      {/* WALLET TRANSACTION HISTORY */}

      <StudentWalletTransactionsTable
        result={transactions.data}
        isLoading={transactions.isLoading}
        errorMessage={transactions.errorMessage}
        selectedType={transactionsQuery.type}
        onTypeChange={setTransactionsType}
        onPageChange={setTransactionsPage}
        onRetry={transactions.refresh}
      />

      {/* WALLET RECHARGE MODAL */}

      {isRechargeOpen && (
        <StudentWalletRechargeModal recharge={recharge} onClose={() => setIsRechargeOpen(false)} />
      )}
    </div>
  );
}

// ============================================
// STUDENT WALLET PAGE
// ============================================

export default function StudentWalletPage({ role }: StudentWalletPageProps) {
  const user = useAuthStore((state) => state.user);

  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  // ============================================
  // REQUIRE AUTHENTICATED LEARNER
  // ============================================

  if (!isAuthenticated || !user || user.role !== role) {
    return null;
  }

  // ============================================
  // TEACHER LEARNING WALLET LAYOUT
  // ============================================

  if (role === "teacher") {
    return (
      <TeacherLayout
        mainClassName="
          min-h-screen min-w-0
          bg-slate-50 text-slate-900
        "
      >
        <StudentWalletContent key={user.id} userId={user.id} role="teacher" />
      </TeacherLayout>
    );
  }

  // ============================================
  // STUDENT WALLET LAYOUT
  // ============================================

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <StudentNavbar />

      <main>
        <StudentWalletContent key={user.id} userId={user.id} role="student" />
      </main>
    </div>
  );
}
