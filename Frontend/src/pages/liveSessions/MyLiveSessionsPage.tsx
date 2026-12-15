import { useState } from "react";

import { Link } from "react-router-dom";

import {
  AlertCircle,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Receipt,
  RefreshCw,
  Search,
  Video,
} from "lucide-react";

import { StudentNavbar } from "../../components/student/StudentNavbar";

import TeacherLayout from "../../components/teacher/layout/TeacherLayout";

import LiveSessionBookingCard from "../../components/liveSessions/LiveSessionBookingCard";

import { useMyLiveSessionBookings } from "../../hooks/useMyLiveSessionBookings";

import { useAuthStore } from "../../store/authStore";

import type { LiveSessionBookingStatus } from "../../types/learnerLiveSession";

interface MyLiveSessionsPageProps {
  role: "student" | "teacher";
}

type BookingStatusFilter = "all" | LiveSessionBookingStatus;

interface BookingStatusOption {
  value: BookingStatusFilter;

  label: string;
}

// ============================================
// CONSTANTS
// ============================================

const PAGE_SIZE = 10;

const BOOKING_STATUS_OPTIONS: BookingStatusOption[] = [
  {
    value: "all",
    label: "All Bookings",
  },
  {
    value: "reserved",
    label: "Reserved",
  },
  {
    value: "confirmed",
    label: "Confirmed",
  },
  {
    value: "expired",
    label: "Expired",
  },
  {
    value: "cancelled",
    label: "Cancelled",
  },
  {
    value: "refund_pending",
    label: "Refund Pending",
  },
  {
    value: "refunded",
    label: "Refunded",
  },
];

// ============================================
// ROLE-SPECIFIC PAGE LAYOUT
// ============================================

export default function MyLiveSessionsPage({ role }: MyLiveSessionsPageProps) {
  const userId = useAuthStore((state) => state.user?.id);

  const content = userId ? (
    <MyLiveSessionsContent key={`${role}:${userId}`} role={role} />
  ) : (
    <div className="p-8 text-center text-slate-500">Please sign in to view your live sessions.</div>
  );

  if (role === "teacher") {
    return (
      <TeacherLayout mainClassName="min-h-screen min-w-0 bg-slate-50 text-slate-900">
        {content}
      </TeacherLayout>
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
// SHARED BOOKING HISTORY
// ============================================

function MyLiveSessionsContent({ role }: MyLiveSessionsPageProps) {
  const [page, setPage] = useState(1);

  const [statusFilter, setStatusFilter] = useState<BookingStatusFilter>("all");

  const { bookings, pagination, isLoading, errorMessage, refresh } = useMyLiveSessionBookings({
    page,

    limit: PAGE_SIZE,

    status: statusFilter === "all" ? undefined : statusFilter,
  });

  // ============================================
  // ROLE-SPECIFIC NAVIGATION
  // ============================================

  const explorePath =
    role === "teacher" ? "/teacher/explore-live-sessions" : "/student/live-sessions";

  const bookingsPath =
    role === "teacher" ? "/teacher/my-live-sessions" : "/student/my-live-sessions";

  const refundsPath = role === "teacher" ? "/teacher/refunds" : "/student/refunds";

  const totalPages = pagination?.totalPages ?? 0;

  // ============================================
  // FILTER ACTIONS
  // ============================================

  const handleStatusChange = (status: BookingStatusFilter): void => {
    setStatusFilter(status);

    setPage(1);
  };

  const handleClearFilters = (): void => {
    setStatusFilter("all");

    setPage(1);
  };

  // ============================================
  // PAGINATION ACTIONS
  // ============================================

  const handlePreviousPage = (): void => {
    if (!isLoading && page > 1) {
      setPage((previous) => previous - 1);
    }
  };

  const handleNextPage = (): void => {
    if (!isLoading && page < totalPages) {
      setPage((previous) => previous + 1);
    }
  };

  // ============================================
  // PAGE CONTENT
  // ============================================

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Page heading */}

      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">My Live Sessions</h1>

          <p className="mt-2 text-sm text-slate-500">
            View your reservations, confirmed bookings and live session history.
          </p>
        </div>

        {/* Page navigation actions */}

        <div className="flex flex-wrap items-center gap-3">
          <Link
            to={refundsPath}
            className="
              inline-flex items-center gap-2
              rounded-lg border border-indigo-200
              bg-white px-4 py-2.5
              text-sm font-semibold text-indigo-600
              transition hover:bg-indigo-50
            "
          >
            <Receipt size={17} />
            Refund History
          </Link>

          <Link
            to={explorePath}
            className="
              inline-flex items-center gap-2
              rounded-lg bg-indigo-600
              px-4 py-2.5 text-sm font-semibold
              text-white transition hover:bg-indigo-700
            "
          >
            <Search size={17} />
            Explore Live Sessions
          </Link>
        </div>
      </div>

      {/* Booking filters */}

      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <label
              htmlFor="booking-status"
              className="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Booking Status
            </label>

            <select
              id="booking-status"
              value={statusFilter}
              onChange={(event) => handleStatusChange(event.target.value as BookingStatusFilter)}
              className="
                min-w-48 rounded-lg
                border border-slate-200 bg-white
                px-3 py-2.5 text-sm text-slate-700
                outline-none focus:border-indigo-500
                focus:ring-2 focus:ring-indigo-100
              "
            >
              {BOOKING_STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {statusFilter !== "all" && (
              <button
                type="button"
                onClick={handleClearFilters}
                className="
                  rounded-lg px-3 py-2.5
                  text-sm font-medium text-slate-600
                  hover:bg-slate-100
                "
              >
                Clear Filter
              </button>
            )}

            <button
              type="button"
              disabled={isLoading}
              onClick={refresh}
              className="
                inline-flex items-center gap-2
                rounded-lg border border-slate-200
                px-4 py-2.5 text-sm font-medium
                text-slate-700 transition hover:bg-slate-100
                disabled:cursor-not-allowed
                disabled:opacity-50
              "
            >
              <RefreshCw size={16} className={isLoading ? "animate-spin" : ""} />
              Refresh
            </button>
          </div>
        </div>
      </div>

      {/* Loading state */}

      {isLoading && (
        <div role="status" className="flex min-h-80 flex-col items-center justify-center gap-3">
          <Loader2 size={32} className="animate-spin text-indigo-600" />

          <p className="text-sm text-slate-500">Loading your live session bookings...</p>
        </div>
      )}

      {/* Error state */}

      {!isLoading && errorMessage && (
        <div
          role="alert"
          className="mt-6 rounded-xl border border-red-200 bg-red-50 p-8 text-center"
        >
          <AlertCircle size={32} className="mx-auto text-red-500" />

          <h2 className="mt-3 text-lg font-semibold text-red-800">Unable to load your bookings</h2>

          <p className="mt-2 text-sm text-red-700">{errorMessage}</p>

          <button
            type="button"
            onClick={refresh}
            className="
              mt-4 rounded-lg bg-red-600
              px-4 py-2 text-sm font-semibold
              text-white hover:bg-red-700
            "
          >
            Try Again
          </button>
        </div>
      )}

      {/* Empty state */}

      {!isLoading && !errorMessage && bookings.length === 0 && (
        <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-indigo-50">
            <Video size={30} className="text-indigo-500" />
          </div>

          <h2 className="mt-4 text-xl font-semibold text-slate-900">No bookings found</h2>

          <p className="mt-2 text-sm text-slate-500">
            {statusFilter === "all"
              ? "No live session bookings are available on this page."
              : "No bookings match the selected status."}
          </p>

          <div className="mt-5 flex flex-wrap justify-center gap-3">
            {statusFilter !== "all" && (
              <button
                type="button"
                onClick={handleClearFilters}
                className="
                    rounded-lg border border-slate-200
                    px-4 py-2.5 text-sm font-medium
                    text-slate-700 hover:bg-slate-100
                  "
              >
                Clear Filter
              </button>
            )}

            <Link
              to={explorePath}
              className="
                  rounded-lg bg-indigo-600
                  px-4 py-2.5 text-sm font-semibold
                  text-white hover:bg-indigo-700
                "
            >
              Explore Live Sessions
            </Link>
          </div>
        </div>
      )}

      {/* Booking listing */}

      {!isLoading && !errorMessage && bookings.length > 0 && (
        <>
          <div className="mb-4 mt-6">
            <p className="text-sm font-medium text-slate-600">
              {pagination?.total ?? bookings.length} bookings found
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            {bookings.map((booking) => (
              <div key={booking.bookingId} className="flex min-w-0 flex-col gap-3">
                <div className="flex-1">
                  <LiveSessionBookingCard booking={booking} />
                </div>

                <Link
                  to={`${bookingsPath}/${booking.bookingId}`}
                  className="
                      inline-flex items-center justify-center
                      gap-2 rounded-lg
                      border border-indigo-200 bg-white
                      px-4 py-2.5 text-sm font-semibold
                      text-indigo-600 transition
                      hover:bg-indigo-50
                    "
                >
                  View Booking
                  <ArrowRight size={16} />
                </Link>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Pagination */}

      {!isLoading && !errorMessage && (page > 1 || totalPages > 1) && (
        <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
          <button
            type="button"
            disabled={page <= 1}
            onClick={handlePreviousPage}
            className="
                inline-flex items-center gap-2
                rounded-lg border border-slate-200
                bg-white px-4 py-2
                text-sm font-medium text-slate-700
                hover:bg-slate-100
                disabled:cursor-not-allowed
                disabled:opacity-50
              "
          >
            <ChevronLeft size={17} />
            Previous
          </button>

          <span className="text-sm font-medium text-slate-600">
            Page {page}
            {totalPages >= page ? ` of ${totalPages}` : ""}
          </span>

          <button
            type="button"
            disabled={page >= totalPages}
            onClick={handleNextPage}
            className="
                inline-flex items-center gap-2
                rounded-lg border border-slate-200
                bg-white px-4 py-2
                text-sm font-medium text-slate-700
                hover:bg-slate-100
                disabled:cursor-not-allowed
                disabled:opacity-50
              "
          >
            Next
            <ChevronRight size={17} />
          </button>
        </div>
      )}
    </section>
  );
}
