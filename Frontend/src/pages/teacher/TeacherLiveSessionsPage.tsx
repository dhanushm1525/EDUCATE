import { useState } from "react";

import { useNavigate } from "react-router-dom";

import { ChevronLeft, ChevronRight, RefreshCw, Video, Plus } from "lucide-react";

import TeacherLayout from "../../components/teacher/layout/TeacherLayout";

import LiveSessionCard from "../../components/teacher/liveSessions/LiveSessionCard";

import LiveSessionFilters from "../../components/teacher/liveSessions/LiveSessionFilters";

import { Button } from "../../components/common/ui/Button";

import { LoadingState } from "../../components/common/ui/LoadingState";

import { EmptyState } from "../../components/common/ui/EmptyState";

import { ErrorState } from "../../components/common/ui/ErrorState";

import { useTeacherLiveSessions } from "../../hooks/useTeacherLiveSessions";

import type { LiveSessionStatus } from "../../types/liveSession";

const PAGE_SIZE = 9;

export default function TeacherLiveSessionsPage() {
  const navigate = useNavigate();

  const [searchInput, setSearchInput] = useState("");

  const [search, setSearch] = useState("");

  const [status, setStatus] = useState<LiveSessionStatus | "">("");

  const [page, setPage] = useState(1);

  const { sessions, pagination, isLoading, error, refresh } = useTeacherLiveSessions({
    page,

    limit: PAGE_SIZE,

    search,

    status: status || undefined,
  });

  const hasActiveFilters = Boolean(search || status);

  // ============================================
  // CREATE LIVE SESSION
  // ============================================

  const handleCreateSession = () => {
    navigate("/teacher/live-sessions/create");
  };

  // ============================================
  // SEARCH HANDLER
  // ============================================

  const handleSearch = () => {
    setSearch(searchInput.trim());

    setPage(1);
  };

  // ============================================
  // STATUS FILTER HANDLER
  // ============================================

  const handleStatusChange = (value: LiveSessionStatus | "") => {
    setStatus(value);

    setPage(1);
  };

  // ============================================
  // CLEAR FILTERS
  // ============================================

  const handleClearFilters = () => {
    setSearchInput("");

    setSearch("");

    setStatus("");

    setPage(1);
  };

  // ============================================
  // PAGINATION
  // ============================================

  const handlePreviousPage = () => {
    setPage((current) => Math.max(1, current - 1));
  };

  const handleNextPage = () => {
    if (pagination && page < pagination.totalPages) {
      setPage((current) => current + 1);
    }
  };

  return (
    <TeacherLayout>
      <div className="space-y-6">
        {/* ============================================
            PAGE HEADER
        ============================================ */}

        <div
          className="
            flex flex-col justify-between gap-4
            sm:flex-row sm:items-center
          "
        >
          <div>
            <h1 className="text-2xl font-semibold text-white">My Live Sessions</h1>

            <p className="mt-1 text-sm text-slate-400">
              Manage your scheduled classes and live teaching sessions.
            </p>
          </div>

          {/* Header actions */}

          <div className="flex flex-wrap items-center gap-3">
            <Button type="button" variant="secondary" onClick={refresh} disabled={isLoading}>
              <RefreshCw size={16} className={isLoading ? "animate-spin" : ""} />
              Refresh
            </Button>

            <Button type="button" onClick={handleCreateSession}>
              <Plus size={17} />
              Create Session
            </Button>
          </div>
        </div>

        {/* ============================================
            SEARCH AND FILTERS
        ============================================ */}

        <LiveSessionFilters
          search={searchInput}
          status={status}
          onSearchChange={setSearchInput}
          onStatusChange={handleStatusChange}
          onSearch={handleSearch}
          onClear={handleClearFilters}
        />

        {/* ============================================
            LOADING AND ERROR STATES
        ============================================ */}

        {isLoading ? (
          <LoadingState message="Loading your live sessions..." />
        ) : error ? (
          <ErrorState message={error} onRetry={refresh} />
        ) : sessions.length === 0 ? (
          <EmptyState
            title={hasActiveFilters ? "No matching live sessions" : "No live sessions found"}
            description={
              hasActiveFilters
                ? "Try a different search or clear your filters."
                : "Create your first live session and start teaching learners in real time."
            }
            icon={<Video size={38} />}
            action={
              hasActiveFilters ? (
                <Button type="button" variant="secondary" onClick={handleClearFilters}>
                  Clear filters
                </Button>
              ) : (
                <Button type="button" onClick={handleCreateSession}>
                  <Plus size={16} />
                  Create Session
                </Button>
              )
            }
          />
        ) : (
          <section className="space-y-5">
            {/* ============================================
                LIST INFORMATION
            ============================================ */}

            <div>
              <h2 className="text-lg font-semibold text-white">Live sessions</h2>

              <p className="mt-1 text-sm text-slate-400">
                Showing {sessions.length} of {pagination?.total ?? sessions.length} sessions
              </p>
            </div>

            {/* ============================================
                SESSION GRID
            ============================================ */}

            <div
              className="
                grid grid-cols-1 gap-5
                lg:grid-cols-2 2xl:grid-cols-3
              "
            >
              {sessions.map((session) => (
                <LiveSessionCard key={session.liveSessionId} session={session} />
              ))}
            </div>
          </section>
        )}

        {/* ============================================
            PAGINATION
        ============================================ */}

        {!isLoading && !error && pagination && (pagination.totalPages > 1 || page > 1) && (
          <div
            className="
                flex flex-wrap items-center
                justify-between gap-3
                border-t border-slate-800 pt-5
              "
          >
            <p className="text-sm text-slate-400">
              Page {page} of {Math.max(1, pagination.totalPages)}
            </p>

            <div className="flex items-center gap-3">
              <Button
                type="button"
                size="sm"
                variant="secondary"
                disabled={page <= 1}
                onClick={handlePreviousPage}
              >
                <ChevronLeft size={16} />
                Previous
              </Button>

              <Button
                type="button"
                size="sm"
                variant="secondary"
                disabled={page >= pagination.totalPages}
                onClick={handleNextPage}
              >
                Next
                <ChevronRight size={16} />
              </Button>
            </div>
          </div>
        )}
      </div>
    </TeacherLayout>
  );
}
