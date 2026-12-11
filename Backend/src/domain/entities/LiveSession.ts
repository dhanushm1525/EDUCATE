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

    // Monetary values are stored in paise.
    price: number;
    currency: "INR";

    // Scheduling
    scheduledStartAt: Date;
    scheduledEndAt: Date;
    durationMinutes: number;

    // Seat management
    maxParticipants: number;
    reservedSeats: number;
    confirmedSeats: number;

    status: LiveSessionStatus;

    // Media room
    roomName?: string;

    // Actual session lifecycle
    publishedAt?: Date;
    startedAt?: Date;
    endedAt?: Date;

    // Completion validation
    completionStatus: LiveSessionCompletionStatus;
    completionReason?: string;
    completionValidatedAt?: Date;
    completionReviewedBy?: string;

    // Financial completion
    earningsReleasedAt?: Date;

    // Cancellation
    cancellationReason?: string;
    cancelledAt?: Date;
    cancelledBy?: string;

    createdAt: Date;
    updatedAt: Date;
}