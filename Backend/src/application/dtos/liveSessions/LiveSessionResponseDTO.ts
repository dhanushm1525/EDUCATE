import { LiveSessionStatus } from "../../../shared/enums/LiveSessionStatus";

import { LiveSessionCompletionStatus } from "../../../shared/enums/LiveSessionCompletionStatus";

export interface LiveSessionResponseDTO {
  liveSessionId: string;

  teacherId: string;

  categoryId: string;

  title: string;

  description: string;

  thumbnailKey?: string;

  language: string;

  objectives: string[];

  requirements: string[];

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
