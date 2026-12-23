import { useCallback, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  RefreshCw,
  ShieldCheck,
  Clock,
  Users,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  FileCheck,
  XCircle,
} from "lucide-react";

import { Button } from "../../components/common/ui/Button";
import { LoadingState } from "../../components/common/ui/LoadingState";
import { ErrorState } from "../../components/common/ui/ErrorState";
import { EmptyState } from "../../components/common/ui/EmptyState";
import AdminSettlementApprovalModal from "../../components/admin/liveSessions/AdminSettlementApprovalModal";
import AdminSettlementRejectionModal from "../../components/admin/liveSessions/AdminSettlementRejectionModal";
import { useFinanceQuery } from "../../hooks/useFinanceQuery";
import { adminLiveSessionSettlementService } from "../../services/adminLiveSessionSettlement.service";
import { formatFinanceDate, formatMoney } from "../../utils/finance";
import type { LiveSession } from "../../types/liveSession";
import type { AdminLiveSessionSettlementRejectionResult } from "../../types/adminLiveSessionSettlement";

// ============================================
// CONFIGURATION
// ============================================

const PAGE_SIZE = 10;
const REVIEW_BASE_PATH = "/admin/live-sessions/settlement-reviews";

// ============================================
// DISPLAY HELPERS
// ============================================

function formatDuration(seconds: number | null | undefined): string {
  if (seconds == null || !Number.isFinite(seconds) || seconds < 0) {
    return "—";
  }

  const totalSeconds = Math.floor(seconds);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const remainingSeconds = totalSeconds % 60;

  return hours > 0
    ? `${hours}h ${minutes}m ${remainingSeconds}s`
    : `${minutes}m ${remainingSeconds}s`;
}

function formatDate(value: string | null | undefined): string {
  return formatFinanceDate(value ?? undefined);
}

function formatStatus(status: string): string {
  return status.replace(/_/g, " ");
}

// ============================================
// STATUS BADGE
// ============================================

function StatusBadge({ status }: { status: string }) {
  const successStatuses = ["validated", "available", "paid", "confirmed", "processed", "refunded"];
  const dangerStatuses = ["rejected", "failed", "reversed", "cancelled"];

  const color = successStatuses.includes(status)
    ? "bg-emerald-500/10 text-emerald-400"
    : dangerStatuses.includes(status)
      ? "bg-red-500/10 text-red-400"
      : "bg-amber-500/10 text-amber-400";

  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium capitalize ${color}`}
    >
      {formatStatus(status)}
    </span>
  );
}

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
// REJECTION RESULT SUMMARY
// ============================================

interface RejectionResultSummaryProps {
  result: AdminLiveSessionSettlementRejectionResult;
  onDismiss: () => void;
}

function RejectionResultSummary({ result, onDismiss }: RejectionResultSummaryProps) {
  const hasUnresolvedRefunds =
    result.refunds.processing > 0 ||
    result.refunds.failed > 0 ||
    result.refunds.followUpRequired > 0;

  const summaryItems = [
    { label: "Processed", value: result.refunds.processed, color: "text-emerald-400" },
    { label: "Processing", value: result.refunds.processing, color: "text-blue-400" },
    { label: "Failed", value: result.refunds.failed, color: "text-red-400" },
    {
      label: "Follow-up required",
      value: result.refunds.followUpRequired,
      color: "text-amber-400",
    },
  ];

  return (
    <section className="space-y-5 rounded-xl border border-slate-800 bg-slate-900 p-5">
      {/* RESULT HEADER */}
      <div className="flex items-start gap-3">
        <XCircle size={23} className="mt-0.5 shrink-0 text-red-400" />

        <div>
          <h2 className="font-semibold text-red-400">Settlement Rejected</h2>
          <p className="mt-2 text-sm text-slate-400">
            The administrative decision has been recorded and applicable refunds have been
            initiated.
          </p>
        </div>
      </div>

      {/* REFUND AMOUNT AND COUNT */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-4">
          <p className="text-sm text-slate-400">Refund amount requested</p>
          <p className="mt-2 text-2xl font-semibold">{formatMoney(result.refundRequestedAmount)}</p>
        </div>

        <div className="rounded-lg border border-slate-800 bg-slate-950 p-4">
          <p className="text-sm text-slate-400">Refund requests</p>
          <p className="mt-2 text-2xl font-semibold">{result.refunds.total}</p>
        </div>
      </div>

      {/* REFUND STATUSES */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {summaryItems.map((item) => (
          <div key={item.label} className="rounded-lg border border-slate-800 bg-slate-950 p-4">
            <p className="text-xs text-slate-400">{item.label}</p>
            <p className={`mt-2 text-xl font-semibold ${item.color}`}>{item.value}</p>
          </div>
        ))}
      </div>

      {/* REFUND FOLLOW-UP WARNING */}
      {hasUnresolvedRefunds && (
        <div className="flex items-start gap-3 rounded-lg border border-amber-500/20 bg-amber-500/10 p-4">
          <AlertCircle size={19} className="mt-0.5 shrink-0 text-amber-400" />
          <p className="text-sm leading-relaxed text-amber-300">
            Some refunds have not been finalized. Review their current status in the booking
            financial records.
          </p>
        </div>
      )}

      <p className="text-xs text-slate-500">
        This summary reflects the outcome of the rejection request. The financial records below show
        the latest retrieved refund statuses.
      </p>

      <Button type="button" variant="secondary" onClick={onDismiss}>
        Dismiss summary
      </Button>
    </section>
  );
}

// ============================================
// ADMIN SETTLEMENT REVIEW DETAILS PAGE
// ============================================

export default function AdminLiveSessionSettlementReviewDetailsPage() {
  const { liveSessionId } = useParams<{ liveSessionId: string }>();

  if (!liveSessionId || !/^[a-fA-F0-9]{24}$/.test(liveSessionId)) {
    return <ErrorState message="Invalid live session ID." />;
  }

  return <AdminSettlementReviewDetailsContent key={liveSessionId} liveSessionId={liveSessionId} />;
}

// ============================================
// REVIEW DETAILS CONTENT PROPS
// ============================================

interface AdminSettlementReviewDetailsContentProps {
  liveSessionId: string;
}

// ============================================
// REVIEW DETAILS CONTENT
// ============================================

function AdminSettlementReviewDetailsContent({
  liveSessionId,
}: AdminSettlementReviewDetailsContentProps) {
  const [page, setPage] = useState(1);

  // ============================================
  // APPROVAL STATE
  // ============================================

  const [approvalSession, setApprovalSession] = useState<LiveSession | null>(null);

  // ============================================
  // REJECTION STATE
  // ============================================

  const [rejectionSession, setRejectionSession] = useState<LiveSession | null>(null);
  const [rejectionResult, setRejectionResult] =
    useState<AdminLiveSessionSettlementRejectionResult | null>(null);

  const isDecisionModalOpen = approvalSession !== null || rejectionSession !== null;

  // ============================================
  // FETCH REVIEW DETAILS
  // ============================================

  const fetchReviewDetails = useCallback(
    (signal: AbortSignal) =>
      adminLiveSessionSettlementService.getReviewDetails(
        liveSessionId,
        { page, limit: PAGE_SIZE },
        signal,
      ),
    [liveSessionId, page],
  );

  const { data, isLoading, errorMessage, refresh } = useFinanceQuery(
    fetchReviewDetails,
    Boolean(liveSessionId),
  );

  // ============================================
  // LOADING / ERROR
  // ============================================

  if (isLoading) {
    return <LoadingState message="Loading settlement review details..." />;
  }

  if (errorMessage || !data) {
    return (
      <div className="space-y-4">
        <Link
          to={REVIEW_BASE_PATH}
          className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white"
        >
          <ArrowLeft size={16} />
          Back to settlement reviews
        </Link>

        {rejectionResult && (
          <RejectionResultSummary
            result={rejectionResult}
            onDismiss={() => setRejectionResult(null)}
          />
        )}

        <ErrorState
          message={errorMessage || "Unable to retrieve review details."}
          onRetry={refresh}
        />
      </div>
    );
  }

  // ============================================
  // DERIVED STATE
  // ============================================

  const { liveSession, teacherName, hostAttendance, administrativeReview, bookings, pagination } =
    data;

  const hasRequest = hasValidReleaseRequest(liveSession);
  const hasRecordedRequest = Boolean(
    liveSession.earningsReleaseRequestedAt || liveSession.earningsReleaseRequestReason,
  );
  const isReviewRequired =
    liveSession.status === "completed" && liveSession.completionStatus === "review_required";

  // ============================================
  // ADMINISTRATIVE ACTION ELIGIBILITY
  // ============================================

  const canReject =
    isReviewRequired &&
    !liveSession.earningsReleasedAt &&
    !liveSession.completionValidatedAt &&
    liveSession.reservedSeats === 0 &&
    !administrativeReview;

  const canApprove = canReject && hasRequest;

  // ============================================
  // ATTENDANCE INFORMATION
  // ============================================

  const attendancePercentage = hostAttendance?.attendancePercentage ?? 0;
  const meetsAttendanceRequirement =
    hostAttendance !== null &&
    hostAttendance.requiredDurationSeconds > 0 &&
    hostAttendance.totalDurationSeconds >= hostAttendance.requiredDurationSeconds;

  const progressPercentage = Math.max(
    0,
    Math.min(Number.isFinite(attendancePercentage) ? attendancePercentage : 0, 100),
  );

  // ============================================
  // RENDER
  // ============================================

  return (
    <div className="space-y-6 text-white">
      {/* BACK LINK */}
      <Link
        to={REVIEW_BASE_PATH}
        className="inline-flex items-center gap-2 text-sm text-slate-400 transition hover:text-white"
      >
        <ArrowLeft size={16} />
        Back to settlement reviews
      </Link>

      {/* ============================================
          PAGE HEADER
      ============================================ */}

      <header className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <StatusBadge status={liveSession.completionStatus} />

            {hasRequest && isReviewRequired && (
              <span className="inline-flex rounded-full bg-blue-500/10 px-2.5 py-1 text-xs font-medium text-blue-400">
                Request submitted
              </span>
            )}
          </div>

          <h1 className="wrap-break-word text-2xl font-semibold">{liveSession.title}</h1>

          <p className="mt-2 text-sm text-slate-400">
            Teacher: {teacherName || liveSession.teacherId}
          </p>

          <p className="mt-1 break-all text-xs text-slate-500">
            Session ID: {liveSession.liveSessionId}
          </p>
        </div>

        {/* ADMINISTRATIVE ACTIONS */}
        <div className="flex flex-wrap gap-3">
          <Button
            type="button"
            variant="secondary"
            disabled={isDecisionModalOpen}
            onClick={refresh}
          >
            <RefreshCw size={16} />
            Refresh
          </Button>

          {/* APPROVE SETTLEMENT */}
          {canApprove && (
            <Button
              type="button"
              disabled={isDecisionModalOpen}
              onClick={() => setApprovalSession(liveSession)}
              className="!bg-emerald-600 hover:!bg-emerald-700"
            >
              <ShieldCheck size={17} />
              Approve Settlement
            </Button>
          )}

          {/* REJECT SETTLEMENT */}
          {canReject && (
            <Button
              type="button"
              variant="danger"
              disabled={isDecisionModalOpen}
              onClick={() => setRejectionSession(liveSession)}
            >
              <XCircle size={17} />
              {liveSession.confirmedSeats > 0 ? "Reject & Refund" : "Reject Settlement"}
            </Button>
          )}
        </div>
      </header>

      {/* ============================================
          REJECTION RESULT SUMMARY
      ============================================ */}

      {rejectionResult && (
        <RejectionResultSummary
          result={rejectionResult}
          onDismiss={() => setRejectionResult(null)}
        />
      )}

      {/* ============================================
          ORIGINAL SYSTEM REVIEW REASON
      ============================================ */}

      {liveSession.completionReason && (
        <section className="rounded-xl border border-amber-500/20 bg-amber-500/10 p-5">
          <div className="flex items-start gap-3">
            <AlertCircle size={22} className="mt-0.5 shrink-0 text-amber-400" />

            <div>
              <h2 className="font-semibold text-amber-300">Original completion evaluation</h2>
              <p className="mt-2 wrap-break-word text-sm leading-relaxed text-amber-200">
                {liveSession.completionReason}
              </p>
            </div>
          </div>
        </section>
      )}

      {/* ============================================
          TEACHER EARNINGS RELEASE REQUEST
      ============================================ */}

      {(isReviewRequired || hasRecordedRequest) && (
        <section className="space-y-5 rounded-xl border border-slate-800 bg-slate-900 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 font-semibold">
              <FileCheck size={20} className="text-indigo-400" />
              Teacher Earnings Release Request
            </h2>

            {hasRequest ? (
              <span className="rounded-full bg-blue-500/10 px-3 py-1.5 text-xs font-medium text-blue-400">
                Submitted
              </span>
            ) : hasRecordedRequest ? (
              <span className="rounded-full bg-red-500/10 px-3 py-1.5 text-xs font-medium text-red-400">
                Invalid request
              </span>
            ) : (
              <span className="rounded-full bg-amber-500/10 px-3 py-1.5 text-xs font-medium text-amber-400">
                Awaiting teacher request
              </span>
            )}
          </div>

          {/* REQUEST NOT SUBMITTED */}
          {!hasRecordedRequest && (
            <div
              role="status"
              className="flex items-start gap-3 rounded-lg border border-amber-500/20 bg-amber-500/10 p-4"
            >
              <Clock size={20} className="mt-0.5 shrink-0 text-amber-400" />

              <div>
                <p className="text-sm font-medium text-amber-300">No release request submitted</p>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">
                  The teacher must submit an explanation before earnings can be manually approved.
                </p>
                <p className="mt-2 text-xs leading-relaxed text-slate-400">
                  The administrator may still investigate the session and reject the settlement with
                  applicable refunds.
                </p>
              </div>
            </div>
          )}

          {/* SUBMITTED REQUEST INFORMATION */}
          {hasRecordedRequest && (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs text-slate-400">Requested by</p>
                  <p className="mt-2 text-sm font-medium">{teacherName || liveSession.teacherId}</p>
                </div>

                <div>
                  <p className="text-xs text-slate-400">Submitted at</p>
                  <p className="mt-2 text-sm font-medium">
                    {formatDate(liveSession.earningsReleaseRequestedAt)}
                  </p>
                </div>
              </div>

              <div className="rounded-lg border border-slate-800 bg-slate-950 p-4">
                <p className="text-xs font-medium text-slate-400">Teacher&apos;s explanation</p>
                <p className="mt-3 whitespace-pre-wrap wrap-break-word text-sm leading-relaxed text-slate-200">
                  {liveSession.earningsReleaseRequestReason || "Explanation unavailable"}
                </p>
              </div>

              {!hasRequest && isReviewRequired && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400"
                >
                  The recorded release request is incomplete or invalid. Settlement approval is
                  unavailable until the issue is resolved.
                </div>
              )}

              {hasRequest && isReviewRequired && !liveSession.earningsReleasedAt && (
                <div className="flex items-start gap-3 rounded-lg border border-blue-500/20 bg-blue-500/5 p-4">
                  <AlertCircle size={19} className="mt-0.5 shrink-0 text-blue-400" />
                  <p className="text-sm leading-relaxed text-slate-300">
                    Review the teacher&apos;s explanation, attendance and financial records before
                    approving or rejecting the settlement.
                  </p>
                </div>
              )}
            </>
          )}
        </section>
      )}

      {/* ============================================
          SESSION SUMMARY
      ============================================ */}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
          <p className="text-sm text-slate-400">Scheduled duration</p>
          <p className="mt-3 text-2xl font-semibold">{liveSession.durationMinutes} min</p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
          <p className="text-sm text-slate-400">Confirmed bookings</p>
          <p className="mt-3 text-2xl font-semibold">{liveSession.confirmedSeats}</p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
          <p className="text-sm text-slate-400">Outstanding reservations</p>
          <p
            className={`mt-3 text-2xl font-semibold ${
              liveSession.reservedSeats > 0 ? "text-amber-400" : "text-white"
            }`}
          >
            {liveSession.reservedSeats}
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
          <p className="text-sm text-slate-400">Session price</p>
          <p className="mt-3 text-2xl font-semibold">{formatMoney(liveSession.price)}</p>
        </div>
      </section>

      {/* ============================================
          SESSION TIMELINE
      ============================================ */}

      <section className="rounded-xl border border-slate-800 bg-slate-900 p-5">
        <h2 className="mb-5 flex items-center gap-2 font-semibold">
          <Clock size={19} className="text-indigo-400" />
          Session timeline
        </h2>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Scheduled start", value: liveSession.scheduledStartAt },
            { label: "Scheduled end", value: liveSession.scheduledEndAt },
            { label: "Actual start", value: liveSession.startedAt },
            { label: "Actual end", value: liveSession.endedAt },
          ].map((item) => (
            <div key={item.label}>
              <p className="text-xs text-slate-400">{item.label}</p>
              <p className="mt-2 text-sm font-medium">{formatDate(item.value)}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ============================================
          TEACHER ATTENDANCE
      ============================================ */}

      <section className="space-y-5 rounded-xl border border-slate-800 bg-slate-900 p-5">
        <h2 className="font-semibold">Teacher attendance</h2>

        {!hostAttendance ? (
          <div className="rounded-lg bg-amber-500/10 p-4 text-sm text-amber-300">
            No teacher attendance record was found. Attendance eligibility cannot be determined from
            this record.
          </div>
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <p className="text-sm text-slate-400">Required duration</p>
                <p className="mt-2 text-xl font-semibold">
                  {formatDuration(hostAttendance.requiredDurationSeconds)}
                </p>
              </div>

              <div>
                <p className="text-sm text-slate-400">Recorded duration</p>
                <p className="mt-2 text-xl font-semibold">
                  {formatDuration(hostAttendance.totalDurationSeconds)}
                </p>
              </div>

              <div>
                <p className="text-sm text-slate-400">Recorded attendance</p>
                <p
                  className={`mt-2 text-xl font-semibold ${
                    meetsAttendanceRequirement ? "text-emerald-400" : "text-amber-400"
                  }`}
                >
                  {attendancePercentage}%
                </p>
              </div>
            </div>

            {/* ATTENDANCE PROGRESS */}
            <div className="relative h-3 rounded-full bg-slate-800">
              <div
                className={`h-full rounded-full ${
                  meetsAttendanceRequirement ? "bg-emerald-500" : "bg-amber-500"
                }`}
                style={{ width: `${progressPercentage}%` }}
              />

              <div className="absolute -top-1 h-5 w-0.5 bg-white" style={{ left: "80%" }} />
            </div>

            <p className="text-xs text-slate-400">
              Automatic settlement requires at least 80% teacher attendance. This is the recorded
              attendance summary, not an independent verification of teaching quality.
            </p>

            {/* CONNECTION SUMMARY */}
            <div className="grid gap-4 border-t border-slate-800 pt-5 sm:grid-cols-2">
              <div>
                <p className="text-xs text-slate-400">First joined</p>
                <p className="mt-1 text-sm">{formatDate(hostAttendance.firstJoinedAt)}</p>
              </div>

              <div>
                <p className="text-xs text-slate-400">Last left</p>
                <p className="mt-1 text-sm">{formatDate(hostAttendance.lastLeftAt)}</p>
              </div>
            </div>

            {/* OPEN INTERVAL WARNING */}
            {hostAttendance.openIntervals > 0 && (
              <div className="rounded-lg border border-amber-500/20 bg-amber-500/10 p-3 text-sm text-amber-300">
                {hostAttendance.openIntervals} attendance interval(s) remain unclosed. Review this
                evidence carefully before making a settlement decision.
              </div>
            )}

            {/* CONNECTION HISTORY */}
            <div>
              <h3 className="mb-3 text-sm font-medium">
                Connection history ({hostAttendance.totalIntervals})
              </h3>

              {hostAttendance.intervals.length === 0 ? (
                <p className="text-sm text-slate-500">No connection intervals recorded.</p>
              ) : (
                <div className="overflow-x-auto rounded-lg border border-slate-800">
                  <table className="w-full min-w-[500px] text-left text-sm">
                    <thead className="bg-slate-950 text-xs text-slate-400">
                      <tr>
                        <th className="px-4 py-3">Joined</th>
                        <th className="px-4 py-3">Left</th>
                        <th className="px-4 py-3">Duration</th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-800">
                      {hostAttendance.intervals.map((interval) => (
                        <tr key={interval.intervalId}>
                          <td className="px-4 py-3">{formatDate(interval.joinedAt)}</td>

                          <td className="px-4 py-3">
                            {interval.leftAt ? (
                              formatDate(interval.leftAt)
                            ) : (
                              <span className="text-amber-400">Unclosed</span>
                            )}
                          </td>

                          <td className="px-4 py-3">{formatDuration(interval.durationSeconds)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {hostAttendance.totalIntervals > hostAttendance.intervals.length && (
                <p className="mt-2 text-xs text-slate-400">
                  Showing the latest {hostAttendance.intervals.length} connection intervals.
                </p>
              )}
            </div>
          </>
        )}
      </section>

      {/* ============================================
          LEARNER BOOKINGS AND FINANCIAL RECORDS
      ============================================ */}

      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Users size={20} className="text-indigo-400" />
          <h2 className="text-lg font-semibold">Bookings and financial records</h2>
        </div>

        <p className="text-sm text-slate-400">
          {pagination.total} booking records associated with this session.
        </p>

        {bookings.length === 0 ? (
          <EmptyState
            title="No bookings found"
            description="There are no booking records on this page."
          />
        ) : (
          <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1100px] text-left text-sm">
                <thead className="border-b border-slate-800 bg-slate-950 text-xs uppercase text-slate-400">
                  <tr>
                    <th className="px-4 py-4">Learner</th>
                    <th className="px-4 py-4">Attendance</th>
                    <th className="px-4 py-4">Payment</th>
                    <th className="px-4 py-4">Commission</th>
                    <th className="px-4 py-4">Teacher earning</th>
                    <th className="px-4 py-4">Refunds</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-800">
                  {bookings.map((booking) => (
                    <tr key={booking.bookingId} className="align-top">
                      {/* LEARNER */}
                      <td className="px-4 py-4">
                        <p className="font-medium">{booking.learnerName || "Unknown learner"}</p>
                        <p className="mt-1 max-w-[180px] break-all text-xs text-slate-500">
                          {booking.learnerId}
                        </p>
                        <p className="my-2">
                          <StatusBadge status={booking.status} />
                        </p>
                        <p className="text-xs text-slate-400">
                          Booked: {formatDate(booking.bookedAt)}
                        </p>
                      </td>

                      {/* ATTENDANCE */}
                      <td className="px-4 py-4">
                        {booking.attendance ? (
                          <>
                            <p className="font-medium">
                              {formatDuration(booking.attendance.totalDurationSeconds)}
                            </p>
                            <p className="mt-1 text-xs text-slate-400">
                              Joined: {formatDate(booking.attendance.firstJoinedAt)}
                            </p>
                            <p className="mt-1 text-xs text-slate-400">
                              Left: {formatDate(booking.attendance.lastLeftAt)}
                            </p>
                          </>
                        ) : (
                          <span className="text-slate-500">No attendance record</span>
                        )}
                      </td>

                      {/* PAYMENT */}
                      <td className="px-4 py-4">
                        {booking.payment ? (
                          <>
                            <p className="font-semibold">{formatMoney(booking.payment.amount)}</p>
                            <div className="mt-2">
                              <StatusBadge status={booking.payment.status} />
                            </div>
                            <p className="mt-2 text-xs text-slate-400">
                              {formatDate(booking.payment.paidAt)}
                            </p>
                          </>
                        ) : (
                          <span className="text-slate-500">No matching payment</span>
                        )}
                      </td>

                      {/* COMMISSION */}
                      <td className="px-4 py-4">
                        {booking.earning ? (
                          <>
                            <p className="font-medium">
                              {formatMoney(booking.earning.commissionAmount)}
                            </p>
                            <p className="mt-1 text-xs text-slate-400">
                              {booking.earning.commissionPercentage}%
                            </p>
                          </>
                        ) : (
                          <span className="text-slate-500">—</span>
                        )}
                      </td>

                      {/* TEACHER EARNINGS */}
                      <td className="px-4 py-4">
                        {booking.earning ? (
                          <>
                            <p className="font-semibold">
                              {formatMoney(booking.earning.teacherAmount)}
                            </p>
                            <div className="mt-2">
                              <StatusBadge status={booking.earning.status} />
                            </div>
                          </>
                        ) : (
                          <span className="text-slate-500">No matching earning</span>
                        )}
                      </td>

                      {/* REFUNDS */}
                      <td className="px-4 py-4">
                        {booking.refunds.length === 0 ? (
                          <span className="text-slate-500">No refunds</span>
                        ) : (
                          <div className="space-y-3">
                            {booking.refunds.map((refund) => (
                              <div key={refund.refundId}>
                                <p className="mb-1 font-medium">{formatMoney(refund.amount)}</p>
                                <StatusBadge status={refund.status} />
                                <p className="mt-1 max-w-[200px] wrap-break-word text-xs text-slate-400">
                                  {refund.reason}
                                </p>
                                <p className="mt-1 text-xs text-slate-500">
                                  Requested: {formatDate(refund.requestedAt)}
                                </p>
                                {refund.processedAt && (
                                  <p className="mt-1 text-xs text-slate-500">
                                    Processed: {formatDate(refund.processedAt)}
                                  </p>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ============================================
            BOOKING PAGINATION
        ============================================ */}

        {(pagination.total > 0 || pagination.page > 1) && (
          <nav
            aria-label="Booking pagination"
            className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-800 bg-slate-900 p-4"
          >
            <p className="text-sm text-slate-400">{pagination.total} total bookings</p>

            <div className="flex items-center gap-3">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                aria-label="Previous booking page"
                disabled={pagination.page <= 1 || isDecisionModalOpen}
                onClick={() => setPage(pagination.page - 1)}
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
                aria-label="Next booking page"
                disabled={pagination.page >= pagination.totalPages || isDecisionModalOpen}
                onClick={() => setPage(pagination.page + 1)}
              >
                <ChevronRight size={16} />
              </Button>
            </div>
          </nav>
        )}
      </section>

      {/* ============================================
          ADMINISTRATIVE DECISION
      ============================================ */}

      {administrativeReview && (
        <section className="space-y-4 rounded-xl border border-slate-700 bg-slate-900 p-5">
          <h2 className="flex items-center gap-2 font-semibold">
            {liveSession.completionStatus === "rejected" ? (
              <XCircle size={20} className="text-red-400" />
            ) : (
              <ShieldCheck size={20} className="text-emerald-400" />
            )}
            Administrative decision
          </h2>

          <StatusBadge status={liveSession.completionStatus} />

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <p className="text-xs text-slate-400">Reviewed by</p>
              <p className="mt-1 break-all text-sm">
                {administrativeReview.reviewedBy || "Not recorded"}
              </p>
            </div>

            <div>
              <p className="text-xs text-slate-400">Reviewed at</p>
              <p className="mt-1 text-sm">{formatDate(administrativeReview.reviewedAt)}</p>
            </div>
          </div>

          <div className="rounded-lg bg-slate-950 p-4">
            <p className="text-xs text-slate-400">
              {liveSession.completionStatus === "rejected" ? "Rejection reason" : "Approval reason"}
            </p>
            <p className="mt-2 whitespace-pre-wrap wrap-break-word text-sm text-slate-200">
              {administrativeReview.reason || "Not recorded"}
            </p>
          </div>
        </section>
      )}

      {/* ============================================
          EARNINGS RELEASE STATUS
      ============================================ */}

      {liveSession.earningsReleasedAt && (
        <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-5">
          <p className="font-semibold text-emerald-400">Earnings released</p>
          <p className="mt-1 text-sm text-emerald-300">
            {formatDate(liveSession.earningsReleasedAt)}
          </p>
        </div>
      )}

      {/* ============================================
          REJECTED SETTLEMENT STATUS
      ============================================ */}

      {liveSession.completionStatus === "rejected" && (
        <div className="flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-5">
          <XCircle size={22} className="mt-0.5 shrink-0 text-red-400" />

          <div>
            <p className="font-semibold text-red-400">Earnings settlement rejected</p>
            <p className="mt-2 text-sm leading-relaxed text-red-200">
              Pending earnings release has been denied. Review the booking financial records for
              individual refund outcomes.
            </p>
          </div>
        </div>
      )}

      {/* ============================================
          OUTSTANDING RESERVATIONS WARNING
      ============================================ */}

      {isReviewRequired && liveSession.reservedSeats > 0 && (
        <div
          role="alert"
          className="rounded-xl border border-amber-500/20 bg-amber-500/10 p-5 text-sm text-amber-300"
        >
          Settlement approval and rejection are unavailable until outstanding seat reservations have
          been resolved.
        </div>
      )}

      {/* ============================================
          APPROVAL MODAL
      ============================================ */}

      {approvalSession &&
        canApprove &&
        !rejectionSession &&
        approvalSession.liveSessionId === liveSessionId && (
          <AdminSettlementApprovalModal
            session={approvalSession}
            onClose={() => setApprovalSession(null)}
            onSuccess={() => {
              setApprovalSession(null);
              refresh();
            }}
          />
        )}

      {/* ============================================
          REJECTION MODAL
      ============================================ */}

      {rejectionSession &&
        canReject &&
        !approvalSession &&
        rejectionSession.liveSessionId === liveSessionId && (
          <AdminSettlementRejectionModal
            session={rejectionSession}
            onClose={() => setRejectionSession(null)}
            onSuccess={(result) => {
              setRejectionResult(result);
              setRejectionSession(null);
              refresh();
            }}
          />
        )}
    </div>
  );
}
