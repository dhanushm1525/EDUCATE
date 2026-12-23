// ============================================
// LIVE SESSION STATUS
// ============================================

export type LiveSessionStatus = "draft" | "scheduled" | "live" | "completed" | "cancelled";

export type LiveSessionCompletionStatus =
  "not_evaluated" | "validated" | "review_required" | "rejected";

// ============================================
// LIVE SESSION
// ============================================

export interface LiveSession {
  liveSessionId: string;

  teacherId: string;

  categoryId: string;

  title: string;

  description: string;

  thumbnailKey?: string;

  language: string;

  objectives: string[];

  requirements: string[];

  // Monetary values are stored in paise.

  price: number;

  currency: "INR";

  scheduledStartAt: string;

  scheduledEndAt: string;

  durationMinutes: number;

  maxParticipants: number;

  reservedSeats: number;

  confirmedSeats: number;

  availableSeats: number;

  status: LiveSessionStatus;

  publishedAt?: string;

  startedAt?: string;

  endedAt?: string;

  completionStatus: LiveSessionCompletionStatus;

  completionReason?: string;

  completionValidatedAt?: string;

  earningsReleaseRequestReason?: string;

  earningsReleaseRequestedAt?: string;

  completionReviewedAt?: string;

  completionReviewReason?: string;

  earningsReleasedAt?: string;

  cancellationReason?: string;

  cancelledAt?: string;

  createdAt: string;

  updatedAt: string;
}

// ============================================
// CREATE LIVE SESSION
// ============================================

export interface CreateLiveSessionRequest {
  categoryId: string;

  title: string;

  description: string;

  language: string;

  objectives?: string[];

  requirements?: string[];

  price: number;

  scheduledStartAt: string;

  durationMinutes: number;

  maxParticipants: number;
}

// ============================================
// UPDATE LIVE SESSION
// ============================================

export type UpdateLiveSessionRequest = Partial<CreateLiveSessionRequest>;

// ============================================
// PAGINATION
// ============================================

export interface LiveSessionPaginationQuery {
  page?: number;

  limit?: number;
}

export interface LiveSessionPagination {
  page: number;

  limit: number;

  total: number;

  totalPages: number;
}

// ============================================
// TEACHER LIVE SESSION FILTERS
// ============================================

export interface TeacherLiveSessionFilters extends LiveSessionPaginationQuery {
  search?: string;

  categoryId?: string;

  status?: LiveSessionStatus;

  completionStatus?: LiveSessionCompletionStatus;

  scheduledFrom?: string;

  scheduledTo?: string;
}

// ============================================
// LIVE SESSION LIST
// ============================================

export interface LiveSessionListResult {
  sessions: LiveSession[];

  pagination: LiveSessionPagination;
}

// ============================================
// CANCEL LIVE SESSION
// ============================================

export interface CancelLiveSessionRequest {
  reason: string;
}

export interface LiveSessionRefundSummary {
  total: number;

  processed: number;

  processing: number;

  failed: number;

  followUpRequired: number;
}

export interface CancelLiveSessionResult {
  liveSessionId: string;

  status: "cancelled";

  alreadyCancelled: boolean;

  refunds: LiveSessionRefundSummary;
}

// ============================================
// LIVE SESSION ATTENDANCE
// ============================================

export interface LiveSessionAttendance {
  attendanceId: string;

  userId: string;

  participantName: string;

  firstJoinedAt: string | null;

  lastLeftAt: string | null;

  totalDurationSeconds: number;
}

export interface LiveSessionAttendanceListResult {
  liveSessionId: string;

  attendance: LiveSessionAttendance[];

  pagination: LiveSessionPagination;
}

// ============================================
// API RESPONSE
// ============================================

export interface LiveSessionApiResponse<T> {
  success: boolean;

  message: string;

  data: T;
}


// ============================================
// REQUEST LIVE SESSION EARNINGS RELEASE
// ============================================

export interface RequestLiveSessionEarningsRelease {
  reason: string;
}

// ============================================
// EARNINGS RELEASE REQUEST RESULT
// ============================================

export interface LiveSessionEarningsReleaseRequestResult {
  liveSessionId: string;

  completionStatus: LiveSessionCompletionStatus;

  earningsReleaseRequestReason: string;

  earningsReleaseRequestedAt: string;
}