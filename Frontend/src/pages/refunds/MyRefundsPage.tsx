import { useEffect, useRef, useState } from "react";

import { Link } from "react-router-dom";

import {
  AlertCircle,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Receipt,
  RefreshCw,
} from "lucide-react";

import { StudentNavbar } from "../../components/student/StudentNavbar";

import TeacherLayout from "../../components/teacher/layout/TeacherLayout";

import RefundCard from "../../components/refunds/RefundCard";

import { refundService } from "../../services/refund.service";

import { useAuthStore } from "../../store/authStore";

import { useToastStore } from "../../store/toastStore";

import { getApiErrorMessage } from "../../utils/apiError";

import type { MyRefundsResult, RefundStatus } from "../../types/refund";

interface MyRefundsPageProps {
  role: "student" | "teacher";
}

interface RefundRequestState {
  requestKey: string | null;

  result: MyRefundsResult | null;

  errorMessage: string | null;
}

type RefundStatusFilter = RefundStatus | "all";

// ============================================
// CONSTANTS
// ============================================

const PAGE_SIZE = 10;

const REFUND_STATUS_OPTIONS: {
  value: RefundStatusFilter;
  label: string;
}[] = [
  {
    value: "all",
    label: "All Refunds",
  },

  {
    value: "requested",
    label: "Requested",
  },

  {
    value: "processing",
    label: "Processing",
  },

  {
    value: "processed",
    label: "Processed",
  },

  {
    value: "failed",
    label: "Failed",
  },
];

// ============================================
// ROLE-SPECIFIC PAGE LAYOUT
// ============================================

export default function MyRefundsPage({ role }: MyRefundsPageProps) {
  const userId = useAuthStore((state) => state.user?.id);

  const content = userId ? (
    <RefundHistoryContent key={`${role}:${userId}`} role={role} />
  ) : (
    <div className="p-8 text-center text-red-600">Unable to identify the authenticated user.</div>
  );

  if (role === "teacher") {
    return (
      <TeacherLayout mainClassName="min-h-screen min-w-0 bg-slate-50">{content}</TeacherLayout>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <StudentNavbar />

      {content}
    </div>
  );
}

// ============================================
// REFUND HISTORY CONTENT
// ============================================

function RefundHistoryContent({ role }: MyRefundsPageProps) {
  const addToast = useToastStore((state) => state.addToast);

  const refreshLockRef = useRef(false);

  // ============================================
  // FILTER AND PAGINATION STATE
  // ============================================

  const [page, setPage] = useState(1);

  const [status, setStatus] = useState<RefundStatusFilter>("all");

  const [refreshKey, setRefreshKey] = useState(0);

  const requestKey = `${page}:${status}:${refreshKey}`;

  // ============================================
  // REFUND REQUEST STATE
  // ============================================

  const [requestState, setRequestState] = useState<RefundRequestState>({
    requestKey: null,

    result: null,

    errorMessage: null,
  });

  const [refreshingRefundId, setRefreshingRefundId] = useState<string | null>(null);

  // ============================================
  // DERIVED STATE
  // ============================================

  const isLoading = requestState.requestKey !== requestKey;

  const result = isLoading ? null : requestState.result;

  const errorMessage = isLoading ? null : requestState.errorMessage;

  const refunds = result?.refunds ?? [];

  const pagination = result?.pagination;

  const isRefreshing = refreshingRefundId !== null;

  const bookingsPath =
    role === "teacher" ? "/teacher/my-live-sessions" : "/student/my-live-sessions";

  // ============================================
  // LOAD REFUND HISTORY
  // ============================================

  useEffect(() => {
    let isActive = true;

    const fetchRefunds = async (): Promise<void> => {
      try {
        const response = await refundService.getMine({
          page,

          limit: PAGE_SIZE,

          status: status === "all" ? undefined : status,
        });

        if (!isActive) {
          return;
        }

        setRequestState({
          requestKey,

          result: response,

          errorMessage: null,
        });
      } catch (error: unknown) {
        if (!isActive) {
          return;
        }

        setRequestState({
          requestKey,

          result: null,

          errorMessage: getApiErrorMessage(error),
        });
      }
    };

    void fetchRefunds();

    return () => {
      isActive = false;
    };
  }, [page, status, requestKey]);

  // ============================================
  // CHANGE REFUND STATUS FILTER
  // ============================================

  const handleStatusChange = (nextStatus: RefundStatusFilter): void => {
    if (refreshLockRef.current) {
      return;
    }

    setStatus(nextStatus);

    setPage(1);
  };

  // ============================================
  // CHANGE PAGE
  // ============================================

  const handlePageChange = (nextPage: number): void => {
    if (refreshLockRef.current || isLoading || nextPage < 1) {
      return;
    }

    if (pagination && nextPage > Math.max(1, pagination.totalPages)) {
      return;
    }

    setPage(nextPage);
  };

  // ============================================
  // REFRESH REFUND HISTORY
  // ============================================

  const handleRefreshHistory = (): void => {
    if (refreshLockRef.current) {
      return;
    }

    setRefreshKey((previous) => previous + 1);
  };

  // ============================================
  // REFRESH INDIVIDUAL REFUND
  // ============================================

  const handleRefreshRefund = async (refundId: string): Promise<void> => {
    if (refreshLockRef.current || isLoading) {
      return;
    }

    const selectedRefund = refunds.find((refund) => refund.refundId === refundId);

    if (!selectedRefund) {
      return;
    }

    if (selectedRefund.status !== "requested" && selectedRefund.status !== "processing") {
      return;
    }

    refreshLockRef.current = true;

    setRefreshingRefundId(refundId);

    try {
      const updatedRefund = await refundService.refresh(refundId);

      if (updatedRefund.status === "processed") {
        addToast(
          "Your refund has been processed successfully.",

          "success",
        );
      } else if (updatedRefund.status === "failed") {
        addToast(
          "Refund processing failed. Please contact support.",

          "error",
        );
      } else {
        addToast(
          "Your refund is awaiting completion.",

          "info",
        );
      }
    } catch (error: unknown) {
      addToast(
        getApiErrorMessage(error),

        "error",
      );
    } finally {
      // A refreshed refund may no longer belong to
      // the selected status filter.

      setPage(1);

      // Reload even after an unsuccessful request to
      // retrieve the latest persisted refund state.

      setRefreshKey((previous) => previous + 1);

      refreshLockRef.current = false;

      setRefreshingRefundId(null);
    }
  };

  // ============================================
  // PAGE CONTENT
  // ============================================

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Back navigation */}

      <div className="mb-6">
        <Link
          to={bookingsPath}
          className="
            inline-flex items-center gap-2
            text-sm font-semibold text-indigo-600
            hover:text-indigo-700
          "
        >
          <ArrowLeft size={18} />
          Back to My Live Sessions
        </Link>
      </div>

      {/* Page heading */}

      <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-indigo-50">
            <Receipt size={28} className="text-indigo-600" />
          </div>

          <div>
            <h1 className="text-3xl font-bold text-slate-900">My Refunds</h1>

            <p className="mt-2 text-sm text-slate-500">
              View your refund history and track pending refunds.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleRefreshHistory}
          disabled={isLoading || isRefreshing}
          className="
            inline-flex items-center gap-2
            rounded-xl border border-slate-200
            bg-white px-4 py-2.5
            text-sm font-semibold text-slate-700
            hover:bg-slate-100
            disabled:cursor-not-allowed
            disabled:opacity-50
          "
        >
          <RefreshCw size={16} className={isLoading ? "animate-spin" : ""} />
          Refresh History
        </button>
      </div>

      {/* Refund status filters */}

      <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2">
            {REFUND_STATUS_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                aria-pressed={status === option.value}
                disabled={isRefreshing}
                onClick={() => handleStatusChange(option.value)}
                className={`
                    rounded-lg px-4 py-2
                    text-sm font-semibold
                    transition
                    disabled:cursor-not-allowed
                    disabled:opacity-50
                    ${
                      status === option.value
                        ? "bg-indigo-600 text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }
                  `}
              >
                {option.label}
              </button>
            ))}
          </div>

          {pagination && (
            <p className="text-sm text-slate-500">
              {pagination.total} {pagination.total === 1 ? "refund" : "refunds"}
            </p>
          )}
        </div>
      </section>

      {/* Loading state */}

      {isLoading && (
        <div role="status" className="flex min-h-60 items-center justify-center gap-3">
          <Loader2 size={28} className="animate-spin text-indigo-600" />

          <span className="text-sm text-slate-500">Loading refunds...</span>
        </div>
      )}

      {/* Error state */}

      {!isLoading && errorMessage && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-5">
          <div className="flex items-start gap-3">
            <AlertCircle size={22} className="mt-0.5 shrink-0 text-red-600" />

            <div>
              <h2 className="font-semibold text-red-800">Unable to load refunds</h2>

              <p className="mt-1 text-sm text-red-700">{errorMessage}</p>

              <button
                type="button"
                onClick={handleRefreshHistory}
                className="
                  mt-3 text-sm font-semibold
                  text-red-800 underline
                "
              >
                Try Again
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Empty state */}

      {!isLoading && !errorMessage && refunds.length === 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white px-6 py-16 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-indigo-50">
            <Receipt size={30} className="text-indigo-500" />
          </div>

          <h2 className="mt-5 text-lg font-bold text-slate-900">No refunds found</h2>

          <p className="mt-2 text-sm text-slate-500">
            {status === "all"
              ? "No refund records are available."
              : "There are no refunds matching the selected status."}
          </p>

          {status !== "all" && (
            <button
              type="button"
              onClick={() => handleStatusChange("all")}
              className="
                  mt-5 rounded-lg bg-indigo-50
                  px-4 py-2.5 text-sm font-semibold
                  text-indigo-600
                  hover:bg-indigo-100
                "
            >
              Show All Refunds
            </button>
          )}

          {page > 1 && (
            <button
              type="button"
              onClick={() => setPage(1)}
              className="
                  mt-5 ml-2 rounded-lg bg-slate-100
                  px-4 py-2.5 text-sm font-semibold
                  text-slate-700
                "
            >
              Return to First Page
            </button>
          )}
        </div>
      )}

      {/* Refund cards */}

      {!isLoading && !errorMessage && refunds.length > 0 && (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {refunds.map((refund) => (
            <RefundCard
              key={refund.refundId}
              refund={refund}
              isRefreshing={refreshingRefundId === refund.refundId}
              isRefreshDisabled={isRefreshing}
              onRefresh={handleRefreshRefund}
            />
          ))}
        </div>
      )}

      {/* Pagination */}

      {!isLoading && !errorMessage && pagination && (pagination.totalPages > 1 || page > 1) && (
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-sm text-slate-500">
            Page {pagination.page} of {Math.max(1, pagination.totalPages)}
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1 || isRefreshing}
              onClick={() => handlePageChange(page - 1)}
              className="
                  inline-flex items-center gap-1
                  rounded-lg border border-slate-200
                  px-3 py-2 text-sm font-medium
                  text-slate-700 hover:bg-slate-50
                  disabled:cursor-not-allowed
                  disabled:opacity-50
                "
            >
              <ChevronLeft size={16} />
              Previous
            </button>

            <button
              type="button"
              disabled={page >= pagination.totalPages || isRefreshing}
              onClick={() => handlePageChange(page + 1)}
              className="
                  inline-flex items-center gap-1
                  rounded-lg border border-slate-200
                  px-3 py-2 text-sm font-medium
                  text-slate-700 hover:bg-slate-50
                  disabled:cursor-not-allowed
                  disabled:opacity-50
                "
            >
              Next
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
