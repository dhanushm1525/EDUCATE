import { useEffect, useMemo, useState } from "react";

import { AlertCircle, ChevronLeft, ChevronRight, Loader2, RefreshCw, Video } from "lucide-react";

import { StudentNavbar } from "../../components/student/StudentNavbar";

import TeacherLayout from "../../components/teacher/layout/TeacherLayout";

import PublicLiveSessionCard from "../../components/liveSessions/PublicLiveSessionCard";

import PublicLiveSessionFilters from "../../components/liveSessions/PublicLiveSessionFilters";

import { usePublishedLiveSessions } from "../../hooks/usePublishedLiveSessions";

import { categoryService } from "../../services/category.service";

import { getApiErrorMessage } from "../../utils/apiError";

import type { Category } from "../../types/category";

import type { PublicLiveSessionFilters as LiveSessionQuery } from "../../types/learnerLiveSession";

interface ExploreLiveSessionsPageProps {
  role: "student" | "teacher";
}

interface FilterValues {
  search: string;
  categoryId: string;
  sortBy: "upcoming" | "price_asc" | "price_desc";
  availableSeatsOnly: boolean;
}

interface CategoriesState {
  categories: Category[];
  isLoading: boolean;
  error: string | null;
}

// ============================================
// CONSTANTS
// ============================================

const PAGE_SIZE = 12;

const INITIAL_FILTERS: FilterValues = {
  search: "",
  categoryId: "",
  sortBy: "upcoming",
  availableSeatsOnly: false,
};

// ============================================
// ROLE-SPECIFIC PAGE LAYOUT
// ============================================

export default function ExploreLiveSessionsPage({ role }: ExploreLiveSessionsPageProps) {
  if (role === "teacher") {
    return (
      <TeacherLayout mainClassName="min-h-screen min-w-0 bg-slate-50 text-slate-900">
        <ExploreLiveSessionsContent role={role} />
      </TeacherLayout>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <StudentNavbar />

      <ExploreLiveSessionsContent role={role} />
    </div>
  );
}

// ============================================
// SHARED LIVE SESSION DISCOVERY
// ============================================

function ExploreLiveSessionsContent({ role }: ExploreLiveSessionsPageProps) {
  const [filterValues, setFilterValues] = useState<FilterValues>(INITIAL_FILTERS);

  const [appliedFilters, setAppliedFilters] = useState<FilterValues>(INITIAL_FILTERS);

  const [page, setPage] = useState(1);

  const [categoryState, setCategoryState] = useState<CategoriesState>({
    categories: [],
    isLoading: true,
    error: null,
  });

  const [categoryRefreshKey, setCategoryRefreshKey] = useState(0);

  // ============================================
  // PREPARE API FILTERS
  // ============================================

  const filters = useMemo<LiveSessionQuery>(
    () => ({
      page,

      limit: PAGE_SIZE,

      search: appliedFilters.search.trim() || undefined,

      categoryId: appliedFilters.categoryId || undefined,

      sortBy: appliedFilters.sortBy,

      availableSeatsOnly: appliedFilters.availableSeatsOnly || undefined,
    }),
    [page, appliedFilters],
  );

  const { sessions, pagination, isLoading, error, refresh } = usePublishedLiveSessions(filters);

  // ============================================
  // LOAD ACTIVE CATEGORIES
  // ============================================

  useEffect(() => {
    let isActive = true;

    const loadCategories = async () => {
      try {
        const categories = await categoryService.getCategories();

        if (!isActive) {
          return;
        }

        setCategoryState({
          categories: categories.filter((category) => category.status === "active"),

          isLoading: false,

          error: null,
        });
      } catch (error: unknown) {
        if (!isActive) {
          return;
        }

        setCategoryState({
          categories: [],

          isLoading: false,

          error: getApiErrorMessage(error),
        });
      }
    };

    void loadCategories();

    return () => {
      isActive = false;
    };
  }, [categoryRefreshKey]);

  // ============================================
  // FILTER ACTIONS
  // ============================================

  const handleApplyFilters = () => {
    setPage(1);

    setAppliedFilters({
      ...filterValues,

      search: filterValues.search.trim(),
    });
  };

  const handleClearFilters = () => {
    setFilterValues(INITIAL_FILTERS);

    setAppliedFilters(INITIAL_FILTERS);

    setPage(1);
  };

  const handleRetryCategories = () => {
    setCategoryState({
      categories: [],

      isLoading: true,

      error: null,
    });

    setCategoryRefreshKey((previous) => previous + 1);
  };

  // ============================================
  // PAGINATION ACTIONS
  // ============================================

  const totalPages = pagination?.totalPages ?? 0;

  const handlePreviousPage = () => {
    if (page > 1 && !isLoading) {
      setPage((previous) => previous - 1);
    }
  };

  const handleNextPage = () => {
    if (page < totalPages && !isLoading) {
      setPage((previous) => previous + 1);
    }
  };

  // ============================================
  // PAGE CONTENT
  // ============================================

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Page heading */}

      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            Explore Live Sessions
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Discover upcoming interactive classes and learn directly from expert instructors.
          </p>
        </div>

        <button
          type="button"
          disabled={isLoading}
          onClick={() => refresh()}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RefreshCw size={16} className={isLoading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      {/* Filters */}

      <PublicLiveSessionFilters
        values={filterValues}
        categories={categoryState.categories}
        isLoadingCategories={categoryState.isLoading}
        onChange={setFilterValues}
        onApply={handleApplyFilters}
        onClear={handleClearFilters}
      />

      {/* Category loading failure */}

      {categoryState.error && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          <div className="flex items-center gap-2">
            <AlertCircle size={16} />

            <span>Categories could not be loaded. You can still browse live sessions.</span>
          </div>

          <button type="button" onClick={handleRetryCategories} className="font-semibold underline">
            Retry
          </button>
        </div>
      )}

      {/* Loading state */}

      {isLoading && (
        <div className="flex min-h-80 flex-col items-center justify-center gap-3">
          <Loader2 size={32} className="animate-spin text-indigo-600" />

          <p className="text-sm text-slate-500">Loading live sessions...</p>
        </div>
      )}

      {/* Error state */}

      {!isLoading && error && (
        <div className="mt-8 rounded-xl border border-red-200 bg-red-50 p-8 text-center">
          <AlertCircle size={32} className="mx-auto text-red-500" />

          <h2 className="mt-3 font-semibold text-red-800">Unable to load live sessions</h2>

          <p className="mt-2 text-sm text-red-600">{error}</p>

          <button
            type="button"
            onClick={() => refresh()}
            className="mt-4 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
          >
            Try Again
          </button>
        </div>
      )}

      {/* Empty state */}

      {!isLoading && !error && sessions.length === 0 && (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-indigo-50">
            <Video size={30} className="text-indigo-500" />
          </div>

          <h2 className="mt-4 text-xl font-semibold text-slate-900">No live sessions found</h2>

          <p className="mt-2 text-sm text-slate-500">
            Try changing your filters or check again later for upcoming sessions.
          </p>

          <button
            type="button"
            onClick={handleClearFilters}
            className="mt-5 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Clear Filters
          </button>
        </div>
      )}

      {/* Session listing */}

      {!isLoading && !error && sessions.length > 0 && (
        <>
          <div className="mb-4 mt-8 flex items-center justify-between">
            <p className="text-sm font-medium text-slate-600">
              {pagination?.total ?? sessions.length} live sessions found
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
            {sessions.map((session) => (
              <PublicLiveSessionCard
                key={session.liveSessionId}
                session={session}
                detailsPath={
                  role === "teacher"
                    ? `/teacher/explore-live-sessions/${session.liveSessionId}`
                    : `/student/live-sessions/${session.liveSessionId}`
                }
              />
            ))}
          </div>

          {/* Pagination */}

          {totalPages > 1 && (
            <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
              <button
                type="button"
                onClick={handlePreviousPage}
                disabled={page <= 1}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <ChevronLeft size={17} />
                Previous
              </button>

              <span className="text-sm font-medium text-slate-600">
                Page {page} of {totalPages}
              </span>

              <button
                type="button"
                onClick={handleNextPage}
                disabled={page >= totalPages}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Next
                <ChevronRight size={17} />
              </button>
            </div>
          )}
        </>
      )}
    </main>
  );
}
