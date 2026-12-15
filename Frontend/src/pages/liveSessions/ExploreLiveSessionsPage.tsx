import { useEffect, useMemo, useState } from "react";

import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  LoaderCircle,
  RefreshCw,
  Video,
} from "lucide-react";

import TeacherLayout from "../../components/teacher/layout/TeacherLayout";

import { StudentNavbar } from "../../components/student/StudentNavbar";

import PublicLiveSessionCard from "../../components/liveSessions/PublicLiveSessionCard";

import PublicLiveSessionFilters from "../../components/liveSessions/PublicLiveSessionFilters";

import type { PublicLiveSessionFilterValues } from "../../components/liveSessions/PublicLiveSessionFilters";

import { usePublishedLiveSessions } from "../../hooks/usePublishedLiveSessions";

import { categoryService } from "../../services/category.service";

import { getApiErrorMessage } from "../../utils/apiError";

import type { Category } from "../../types/category";

import type { PublicLiveSessionFilters as SessionFilters } from "../../types/learnerLiveSession";

// ============================================
// CONSTANTS
// ============================================

const PAGE_SIZE = 12;

const INITIAL_FILTERS: PublicLiveSessionFilterValues = {
  search: "",

  categoryId: "",

  sortBy: "upcoming",

  availableSeatsOnly: false,
};

// ============================================
// PAGE PROPS
// ============================================

interface ExploreLiveSessionsPageProps {
  role: "student" | "teacher";
}

// ============================================
// ROLE-BASED PAGE LAYOUT
// ============================================

export default function ExploreLiveSessionsPage({ role }: ExploreLiveSessionsPageProps) {
  if (role === "teacher") {
    return (
      <TeacherLayout mainClassName="min-h-screen min-w-0 bg-slate-50 text-slate-900">
        <ExploreLiveSessionsContent />
      </TeacherLayout>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <StudentNavbar />

      <ExploreLiveSessionsContent />
    </div>
  );
}

// ============================================
// CATEGORY LOAD STATE
// ============================================

interface CategoryLoadState {
  categories: Category[];

  error: string | null;

  requestKey: number;
}

// ============================================
// SHARED DISCOVERY CONTENT
// ============================================

function ExploreLiveSessionsContent() {
  const [filterValues, setFilterValues] = useState<PublicLiveSessionFilterValues>(INITIAL_FILTERS);

  const [appliedFilters, setAppliedFilters] =
    useState<PublicLiveSessionFilterValues>(INITIAL_FILTERS);

  const [page, setPage] = useState(1);

  const [categoryRefreshKey, setCategoryRefreshKey] = useState(0);

  const [categoryState, setCategoryState] = useState<CategoryLoadState | null>(null);

  // ============================================
  // API FILTERS
  // ============================================

  const apiFilters = useMemo<SessionFilters>(
    () => ({
      page,

      limit: PAGE_SIZE,

      search: appliedFilters.search.trim() || undefined,

      categoryId: appliedFilters.categoryId || undefined,

      sortBy: appliedFilters.sortBy,

      availableSeatsOnly: appliedFilters.availableSeatsOnly,
    }),

    [page, appliedFilters],
  );

  const {
    sessions,

    pagination,

    isLoading,

    error,

    refresh,
  } = usePublishedLiveSessions(apiFilters);

  // ============================================
  // LOAD CATEGORIES
  // ============================================

  useEffect(() => {
    let cancelled = false;

    const loadCategories = async (): Promise<void> => {
      try {
        const categories = await categoryService.getCategories();

        if (cancelled) {
          return;
        }

        setCategoryState({
          categories: categories.filter((category) => category.status === "active"),

          error: null,

          requestKey: categoryRefreshKey,
        });
      } catch (error: unknown) {
        if (cancelled) {
          return;
        }

        setCategoryState({
          categories: [],

          error: getApiErrorMessage(error),

          requestKey: categoryRefreshKey,
        });
      }
    };

    void loadCategories();

    return () => {
      cancelled = true;
    };
  }, [categoryRefreshKey]);

  // ============================================
  // CATEGORY STATE
  // ============================================

  const currentCategoryState =
    categoryState?.requestKey === categoryRefreshKey ? categoryState : null;

  const categories = currentCategoryState?.categories ?? [];

  const categoryError = currentCategoryState?.error ?? null;

  const isLoadingCategories = currentCategoryState === null;

  // ============================================
  // FILTER HANDLERS
  // ============================================

  const handleApplyFilters = (): void => {
    setPage(1);

    setAppliedFilters({
      ...filterValues,

      search: filterValues.search.trim(),
    });
  };

  const handleClearFilters = (): void => {
    setFilterValues(INITIAL_FILTERS);

    setAppliedFilters({
      ...INITIAL_FILTERS,
    });

    setPage(1);
  };

  // ============================================
  // PAGINATION
  // ============================================

  const totalPages = Math.max(1, pagination?.totalPages ?? 1);

  const handlePreviousPage = (): void => {
    setPage((previous) => Math.max(1, Math.min(previous - 1, totalPages)));
  };

  const handleNextPage = (): void => {
    setPage((previous) => Math.min(previous + 1, totalPages));
  };

  // ============================================
  // PAGE CONTENT
  // ============================================

  return (
    <div className="min-h-screen bg-slate-50 px-6 py-8 text-slate-900">
      <div className="mx-auto max-w-7xl space-y-6">
        {/* PAGE HEADER */}

        <header className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">Explore Live Sessions</h1>

            <p className="mt-2 text-sm text-slate-500">
              Learn directly from teachers in scheduled interactive classes.
            </p>
          </div>

          <button
            type="button"
            onClick={refresh}
            disabled={isLoading}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </header>

        {/* SEARCH AND FILTERS */}

        <PublicLiveSessionFilters
          values={filterValues}
          categories={categories}
          isLoadingCategories={isLoadingCategories}
          onChange={setFilterValues}
          onApply={handleApplyFilters}
          onClear={handleClearFilters}
        />

        {/* CATEGORY FETCH ERROR */}

        {categoryError && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4">
            <p className="text-sm text-amber-700">
              Categories could not be loaded. You can still browse live sessions.
            </p>

            <button
              type="button"
              onClick={() => {
                setCategoryRefreshKey((previous) => previous + 1);
              }}
              className="text-sm font-medium text-amber-800 underline"
            >
              Retry categories
            </button>
          </div>
        )}

        {/* RESULTS HEADER */}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-slate-900">Available Live Sessions</h2>

          {!isLoading && !error && pagination && (
            <span className="text-sm text-slate-500">
              {pagination.total} {pagination.total === 1 ? "session" : "sessions"} found
            </span>
          )}
        </div>

        {/* LOADING STATE */}

        {isLoading && (
          <div
            role="status"
            className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white p-12"
          >
            <LoaderCircle size={30} className="animate-spin text-indigo-600" />

            <p className="mt-3 text-sm text-slate-500">Loading live sessions...</p>
          </div>
        )}

        {/* ERROR STATE */}

        {!isLoading && error && (
          <div
            role="alert"
            className="flex flex-col items-center justify-center rounded-xl border border-red-200 bg-white p-12 text-center"
          >
            <AlertCircle size={30} className="text-red-500" />

            <p className="mt-3 text-sm text-red-600">{error}</p>

            <button
              type="button"
              onClick={refresh}
              className="mt-4 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
            >
              Try Again
            </button>
          </div>
        )}

        {/* EMPTY STATE */}

        {!isLoading && !error && sessions.length === 0 && (
          <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white p-12 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-indigo-50">
              <Video size={30} className="text-indigo-500" />
            </div>

            <h3 className="mt-5 text-lg font-semibold text-slate-900">No live sessions found</h3>

            <p className="mt-2 max-w-md text-sm text-slate-500">
              Try adjusting your search or clearing the selected filters.
            </p>

            <button
              type="button"
              onClick={page > 1 ? handlePreviousPage : handleClearFilters}
              className="mt-5 rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
            >
              {page > 1 ? "Previous Page" : "Clear Filters"}
            </button>
          </div>
        )}

        {/* SESSION GRID */}

        {!isLoading && !error && sessions.length > 0 && (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
            {sessions.map((session) => (
              <PublicLiveSessionCard key={session.liveSessionId} session={session} />
            ))}
          </div>
        )}

        {/* PAGINATION */}

        {!isLoading && !error && pagination && (pagination.totalPages > 1 || page > 1) && (
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white px-5 py-4">
            <p className="text-sm text-slate-500">
              Page <span className="font-medium text-slate-900">{page}</span> of {totalPages}
            </p>

            <div className="flex items-center gap-3">
              <button
                type="button"
                disabled={page <= 1}
                onClick={handlePreviousPage}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <ChevronLeft size={17} />
                Previous
              </button>

              <button
                type="button"
                disabled={page >= totalPages}
                onClick={handleNextPage}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Next
                <ChevronRight size={17} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
