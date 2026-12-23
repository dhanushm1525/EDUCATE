import { useCallback, useState } from "react";

import type { FormEvent } from "react";

import { Link } from "react-router-dom";

import {
  ClipboardCheck,
  Search,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  AlertCircle,
  Clock,
  FileCheck,
} from "lucide-react";

import { Button } from "../../components/common/ui/Button";
import { LoadingState } from "../../components/common/ui/LoadingState";
import { ErrorState } from "../../components/common/ui/ErrorState";
import { EmptyState } from "../../components/common/ui/EmptyState";

import { useFinanceQuery } from "../../hooks/useFinanceQuery";

import { adminLiveSessionSettlementService } from "../../services/adminLiveSessionSettlement.service";

import { categoryService } from "../../services/category.service";

import { formatFinanceDate } from "../../utils/finance";

import type { AdminLiveSessionSettlementReviewFilters } from "../../types/adminLiveSessionSettlement";

import type { LiveSession } from "../../types/liveSession";

// ============================================
// CONFIGURATION
// ============================================

const PAGE_SIZE = 10;

const REVIEW_BASE_PATH = "/admin/live-sessions/settlement-reviews";

const INPUT_CLASS =
  "w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white outline-none transition focus:border-indigo-500";

// ============================================
// FILTER FORM
// ============================================

interface ReviewFilterForm {
  search: string;

  teacherId: string;

  categoryId: string;

  scheduledFrom: string;

  scheduledTo: string;
}

const INITIAL_FILTERS: ReviewFilterForm = {
  search: "",

  teacherId: "",

  categoryId: "",

  scheduledFrom: "",

  scheduledTo: "",
};

// ============================================
// RELEASE REQUEST VALIDATION
// ============================================

function hasValidReleaseRequest(session: LiveSession): boolean {
  const reason = session.earningsReleaseRequestReason?.trim();

  if (
    !reason ||
    reason.length < 10 ||
    reason.length > 1000 ||
    !session.earningsReleaseRequestedAt ||
    !session.endedAt
  ) {
    return false;
  }

  const requestedAt = new Date(session.earningsReleaseRequestedAt).getTime();

  const endedAt = new Date(session.endedAt).getTime();

  return (
    Number.isFinite(requestedAt) &&
    Number.isFinite(endedAt) &&
    requestedAt >= endedAt &&
    requestedAt <= Date.now()
  );
}

// ============================================
// ADMIN SETTLEMENT REVIEW PAGE
// ============================================

export default function AdminLiveSessionSettlementReviewsPage() {
  const [form, setForm] = useState<ReviewFilterForm>(INITIAL_FILTERS);

  const [filterError, setFilterError] = useState<string | null>(null);

  const [query, setQuery] = useState<AdminLiveSessionSettlementReviewFilters>({
    page: 1,

    limit: PAGE_SIZE,
  });

  // ============================================
  // FETCH SETTLEMENT REVIEWS
  // ============================================

  const fetchReviews = useCallback(
    (signal: AbortSignal) =>
      adminLiveSessionSettlementService.getReviews(
        query,

        signal,
      ),
    [query],
  );

  const {
    data,

    isLoading,

    errorMessage,

    refresh,
  } = useFinanceQuery(fetchReviews);

  // ============================================
  // FETCH CATEGORIES
  // ============================================

  const categoriesQuery = useFinanceQuery(categoryService.getCategories);

  const categories = categoriesQuery.data ?? [];

  const sessions = data?.sessions ?? [];

  const pagination = data?.pagination;

  // ============================================
  // RELEASE REQUEST SUMMARY
  // ============================================

  const submittedRequestCount = sessions.filter(hasValidReleaseRequest).length;

  const awaitingRequestCount = sessions.filter(
    (session) => !session.earningsReleaseRequestReason && !session.earningsReleaseRequestedAt,
  ).length;

  // ============================================
  // FILTER HANDLERS
  // ============================================

  const updateFilter = (field: keyof ReviewFilterForm, value: string) => {
    setForm((previous) => ({
      ...previous,

      [field]: value,
    }));

    setFilterError(null);
  };

  const handleApplyFilters = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const teacherId = form.teacherId.trim().toLowerCase();

    if (teacherId && !/^[a-f0-9]{24}$/.test(teacherId)) {
      setFilterError("Enter a valid 24-character teacher ID.");

      return;
    }

    if (form.scheduledFrom && form.scheduledTo && form.scheduledFrom > form.scheduledTo) {
      setFilterError("The start date cannot exceed the end date.");

      return;
    }

    // Interpret selected dates in Indian Standard Time.

    const scheduledFrom = form.scheduledFrom
      ? new Date(`${form.scheduledFrom}T00:00:00+05:30`)
      : undefined;

    const scheduledTo = form.scheduledTo
      ? new Date(`${form.scheduledTo}T23:59:59.999+05:30`)
      : undefined;

    if (
      (scheduledFrom && !Number.isFinite(scheduledFrom.getTime())) ||
      (scheduledTo && !Number.isFinite(scheduledTo.getTime()))
    ) {
      setFilterError("Enter a valid scheduled date range.");

      return;
    }

    setFilterError(null);

    setQuery({
      page: 1,

      limit: PAGE_SIZE,

      search: form.search.trim() || undefined,

      teacherId: teacherId || undefined,

      categoryId: form.categoryId || undefined,

      scheduledFrom: scheduledFrom?.toISOString(),

      scheduledTo: scheduledTo?.toISOString(),
    });
  };

  const handleResetFilters = () => {
    setForm(INITIAL_FILTERS);

    setFilterError(null);

    setQuery({
      page: 1,

      limit: PAGE_SIZE,
    });
  };

  const changePage = (page: number) => {
    if (page < 1 || isLoading || (pagination && page > Math.max(pagination.totalPages, 1))) {
      return;
    }

    setQuery((previous) => ({
      ...previous,

      page,
    }));
  };

  const hasFilters = Boolean(
    query.search || query.teacherId || query.categoryId || query.scheduledFrom || query.scheduledTo,
  );

  // ============================================
  // RENDER
  // ============================================

  return (
    <div className="space-y-6 text-white">
      {/* PAGE HEADER */}

      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <ClipboardCheck size={28} className="text-indigo-400" />

            <h1 className="text-2xl font-semibold">Live Session Settlement Reviews</h1>
          </div>

          <p className="mt-2 text-sm text-slate-400">
            Review incomplete sessions, teacher release requests and pending earnings.
          </p>
        </div>

        <Button type="button" variant="secondary" loading={isLoading} onClick={refresh}>
          <RefreshCw size={16} />
          Refresh
        </Button>
      </header>

      {/* REVIEW SUMMARY */}

      {!isLoading && !errorMessage && pagination && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {/* TOTAL PENDING REVIEWS */}

          <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-400">
                {hasFilters ? "Matching reviews" : "Pending settlement reviews"}
              </p>

              <AlertCircle size={20} className="text-amber-400" />
            </div>

            <p className="mt-3 text-3xl font-semibold">{pagination.total}</p>

            <p className="mt-2 text-xs text-slate-500">Across all matching pages</p>
          </div>

          {/* SUBMITTED REQUESTS */}

          <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-400">Requests submitted</p>

              <FileCheck size={20} className="text-blue-400" />
            </div>

            <p className="mt-3 text-3xl font-semibold text-blue-400">{submittedRequestCount}</p>

            <p className="mt-2 text-xs text-slate-500">On this page</p>
          </div>

          {/* AWAITING TEACHER REQUESTS */}

          <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-400">Awaiting teacher request</p>

              <Clock size={20} className="text-amber-400" />
            </div>

            <p className="mt-3 text-3xl font-semibold text-amber-400">{awaitingRequestCount}</p>

            <p className="mt-2 text-xs text-slate-500">On this page</p>
          </div>
        </div>
      )}

      {/* FILTERS */}

      <form
        onSubmit={handleApplyFilters}
        className="space-y-4 rounded-xl border border-slate-800 bg-slate-900 p-5"
      >
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {/* SEARCH */}

          <label className="space-y-2">
            <span className="text-sm text-slate-400">Search sessions</span>

            <input
              type="search"
              value={form.search}
              maxLength={150}
              placeholder="Search by title"
              className={INPUT_CLASS}
              onChange={(event) =>
                updateFilter(
                  "search",

                  event.target.value,
                )
              }
            />
          </label>

          {/* TEACHER ID */}

          <label className="space-y-2">
            <span className="text-sm text-slate-400">Teacher ID</span>

            <input
              type="text"
              value={form.teacherId}
              maxLength={24}
              placeholder="Enter teacher ID"
              className={INPUT_CLASS}
              onChange={(event) =>
                updateFilter(
                  "teacherId",

                  event.target.value,
                )
              }
            />
          </label>

          {/* CATEGORY */}

          <label className="space-y-2">
            <span className="text-sm text-slate-400">Category</span>

            <select
              value={form.categoryId}
              disabled={categoriesQuery.isLoading || Boolean(categoriesQuery.errorMessage)}
              className={INPUT_CLASS}
              onChange={(event) =>
                updateFilter(
                  "categoryId",

                  event.target.value,
                )
              }
            >
              <option value="">All categories</option>

              {categories.map((category) => (
                <option key={category.categoryId} value={category.categoryId}>
                  {category.name}
                </option>
              ))}
            </select>
          </label>

          {/* SCHEDULED FROM */}

          <label className="space-y-2">
            <span className="text-sm text-slate-400">Scheduled from (IST)</span>

            <input
              type="date"
              value={form.scheduledFrom}
              className={INPUT_CLASS}
              onChange={(event) =>
                updateFilter(
                  "scheduledFrom",

                  event.target.value,
                )
              }
            />
          </label>

          {/* SCHEDULED TO */}

          <label className="space-y-2">
            <span className="text-sm text-slate-400">Scheduled to (IST)</span>

            <input
              type="date"
              value={form.scheduledTo}
              className={INPUT_CLASS}
              onChange={(event) =>
                updateFilter(
                  "scheduledTo",

                  event.target.value,
                )
              }
            />
          </label>

          {/* FILTER ACTIONS */}

          <div className="flex items-end gap-2">
            <Button type="submit" loading={isLoading}>
              <Search size={16} />
              Apply filters
            </Button>

            <Button type="button" variant="secondary" onClick={handleResetFilters}>
              Reset
            </Button>
          </div>
        </div>

        {/* CATEGORY ERROR */}

        {categoriesQuery.errorMessage && (
          <div className="flex flex-wrap items-center gap-2 text-sm text-amber-400">
            <span>Unable to load categories.</span>

            <button type="button" className="underline" onClick={categoriesQuery.refresh}>
              Retry
            </button>
          </div>
        )}

        {/* FILTER ERROR */}

        {filterError && (
          <p role="alert" className="text-sm text-red-400">
            {filterError}
          </p>
        )}
      </form>

      {/* LOADING / ERROR / EMPTY */}

      {isLoading ? (
        <LoadingState message="Loading settlement reviews..." />
      ) : errorMessage ? (
        <ErrorState message={errorMessage} onRetry={refresh} />
      ) : (
        <>
          {sessions.length === 0 ? (
            <EmptyState
              title={hasFilters ? "No matching reviews" : "No pending settlement reviews"}
              description={
                hasFilters
                  ? "Try changing the selected filters."
                  : "There are no sessions awaiting administrative settlement review on this page."
              }
              icon={<ClipboardCheck size={40} />}
            />
          ) : (
            <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[1100px] text-left text-sm">
                  <thead className="border-b border-slate-800 bg-slate-950/60 text-xs uppercase tracking-wide text-slate-400">
                    <tr>
                      <th className="px-5 py-4">Session</th>

                      <th className="px-5 py-4">Scheduled start</th>

                      <th className="px-5 py-4">Duration</th>

                      <th className="px-5 py-4">Bookings</th>

                      <th className="px-5 py-4">Review reason</th>

                      <th className="px-5 py-4">Teacher request</th>

                      <th className="px-5 py-4">Action</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-800">
                    {sessions.map((session) => {
                      const hasRequest = hasValidReleaseRequest(session);

                      const hasRecordedRequest = Boolean(
                        session.earningsReleaseRequestReason || session.earningsReleaseRequestedAt,
                      );

                      return (
                        <tr
                          key={session.liveSessionId}
                          className="transition hover:bg-slate-800/40"
                        >
                          {/* SESSION */}

                          <td className="px-5 py-4">
                            <p className="font-medium text-white">{session.title}</p>

                            <p className="mt-1 break-all text-xs text-slate-500">
                              Teacher: {session.teacherId}
                            </p>
                          </td>

                          {/* SCHEDULED START */}

                          <td className="whitespace-nowrap px-5 py-4 text-slate-300">
                            {formatFinanceDate(session.scheduledStartAt)}
                          </td>

                          {/* DURATION */}

                          <td className="whitespace-nowrap px-5 py-4 text-slate-300">
                            {session.durationMinutes} min
                          </td>

                          {/* BOOKINGS */}

                          <td className="px-5 py-4 text-slate-300">{session.confirmedSeats}</td>

                          {/* SYSTEM REVIEW REASON */}

                          <td className="max-w-xs px-5 py-4">
                            <p className="wrap-break-word text-sm leading-relaxed text-amber-300">
                              {session.completionReason || "Reason not recorded"}
                            </p>
                          </td>

                          {/* TEACHER REQUEST STATUS */}

                          <td className="px-5 py-4">
                            {hasRequest ? (
                              <div className="space-y-2">
                                <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-blue-500/10 px-2.5 py-1 text-xs font-medium text-blue-400">
                                  <FileCheck size={13} />
                                  Request submitted
                                </span>

                                {session.earningsReleaseRequestedAt && (
                                  <p className="text-xs text-slate-500">
                                    {formatFinanceDate(session.earningsReleaseRequestedAt)}
                                  </p>
                                )}
                              </div>
                            ) : hasRecordedRequest ? (
                              <div className="space-y-2">
                                <span className="inline-flex items-center gap-1.5 rounded-full bg-red-500/10 px-2.5 py-1 text-xs font-medium text-red-400">
                                  <AlertCircle size={13} />
                                  Invalid request
                                </span>

                                <p className="text-xs text-slate-500">Approval unavailable</p>
                              </div>
                            ) : (
                              <div className="space-y-2">
                                <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-amber-500/10 px-2.5 py-1 text-xs font-medium text-amber-400">
                                  <Clock size={13} />
                                  Awaiting request
                                </span>

                                <p className="text-xs text-slate-500">
                                  Teacher explanation required
                                </p>
                              </div>
                            )}
                          </td>

                          {/* REVIEW ACTION */}

                          <td className="px-5 py-4">
                            <Link
                              to={`${REVIEW_BASE_PATH}/${session.liveSessionId}`}
                              className={
                                hasRequest
                                  ? "inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-indigo-500/10 px-3 py-2 text-sm font-medium text-indigo-300 transition hover:bg-indigo-500/20"
                                  : "inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-slate-800 px-3 py-2 text-sm font-medium text-slate-300 transition hover:bg-slate-700"
                              }
                            >
                              {hasRequest ? "Review Request" : "View Details"}

                              <ArrowRight size={15} />
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* PAGINATION */}

          {pagination && (pagination.total > 0 || pagination.page > 1) && (
            <nav
              aria-label="Settlement review pagination"
              className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-800 bg-slate-900 p-4"
            >
              <p className="text-sm text-slate-400">{pagination.total} matching reviews</p>

              <div className="flex items-center gap-3">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  aria-label="Previous page"
                  disabled={pagination.page <= 1}
                  onClick={() => changePage(pagination.page - 1)}
                >
                  <ChevronLeft size={16} />
                </Button>

                <span className="text-sm text-slate-300">
                  Page {pagination.page} of {Math.max(pagination.totalPages, 1)}
                </span>

                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  aria-label="Next page"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => changePage(pagination.page + 1)}
                >
                  <ChevronRight size={16} />
                </Button>
              </div>
            </nav>
          )}
        </>
      )}
    </div>
  );
}
