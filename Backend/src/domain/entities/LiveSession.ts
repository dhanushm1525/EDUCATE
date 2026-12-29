import { LiveSessionStatus } from "../../shared/enums/LiveSessionStatus";

import { LiveSessionCompletionStatus } from "../../shared/enums/LiveSessionCompletionStatus";

export interface LiveSession {
  liveSessionId?: string;

  teacherId: string;

  categoryId: string;

  title: string;

  description: string;

  thumbnailKey?: string;

  language: string;

  objectives?: string[];

  requirements?: string[];

  // ============================================
  // PRICING
  // Monetary amounts are stored in paise.
  // ============================================

  price: number;

  currency: "INR";

  // ============================================
  // SCHEDULING
  // ============================================

  scheduledStartAt: Date;

  scheduledEndAt: Date;

  durationMinutes: number;

  // ============================================
  // SEAT MANAGEMENT
  // ============================================

  maxParticipants: number;

  reservedSeats: number;

  confirmedSeats: number;

  // ============================================
  // SESSION STATUS
  // ============================================

  status: LiveSessionStatus;

  // ============================================
  // MEDIA ROOM
  // ============================================

  roomName?: string;

  // ============================================
  // ACTUAL SESSION LIFECYCLE
  // ============================================

  publishedAt?: Date;

  startedAt?: Date;

  endedAt?: Date;

  // ============================================
  // AUTOMATIC COMPLETION VALIDATION
  // ============================================

  completionStatus: LiveSessionCompletionStatus;

  completionReason?: string;

  completionValidatedAt?: Date;

  // ============================================
  // TEACHER EARNINGS RELEASE REQUEST
  // ============================================

  earningsReleaseRequestReason?: string;

  earningsReleaseRequestedAt?: Date;

  // ============================================
  // ADMINISTRATIVE COMPLETION REVIEW
  // ============================================

  completionReviewedBy?: string;

  completionReviewedAt?: Date;

  completionReviewReason?: string;

  // ============================================
  // FINANCIAL COMPLETION
  // ============================================

  earningsReleasedAt?: Date;

  // ============================================
  // CANCELLATION
  // ============================================

  cancellationReason?: string;

  cancelledAt?: Date;

  cancelledBy?: string;

  // ============================================
  // TIMESTAMPS
  // ============================================

  createdAt: Date;

  updatedAt: Date;
}
