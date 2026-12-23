import { LiveSession } from "../../entities/LiveSession";

import { LiveSessionStatus } from "../../../shared/enums/LiveSessionStatus";

import { LiveSessionCompletionStatus } from "../../../shared/enums/LiveSessionCompletionStatus";

export interface LiveSessionPagination {
  page: number;
  limit: number;
}

export interface LiveSessionListQuery extends LiveSessionPagination {
  search?: string;

  categoryId?: string;

  status?: LiveSessionStatus;

  completionStatus?: LiveSessionCompletionStatus;

  scheduledFrom?: Date;

  scheduledTo?: Date;
}

export interface PublicLiveSessionQuery extends LiveSessionPagination {
  search?: string;

  categoryId?: string;

  minPrice?: number;

  maxPrice?: number;

  language?: string;

  scheduledFrom?: Date;

  scheduledTo?: Date;

  availableSeatsOnly?: boolean;

  sortBy?: "upcoming" | "price_asc" | "price_desc";
}

export interface AdminLiveSessionQuery extends LiveSessionListQuery {
  teacherId?: string;
}

export interface LiveSessionListResult {
  sessions: LiveSession[];

  total: number;
}

export type LiveSessionEditableFields = Partial<
  Pick<
    LiveSession,
    | "categoryId"
    | "title"
    | "description"
    | "thumbnailKey"
    | "language"
    | "objectives"
    | "requirements"
    | "price"
    | "scheduledStartAt"
    | "scheduledEndAt"
    | "durationMinutes"
    | "maxParticipants"
  >
>;

export interface ILiveSessionRepository {
  create(session: LiveSession): Promise<LiveSession>;

  findById(liveSessionId: string): Promise<LiveSession | null>;

  findByIds(
    liveSessionIds: string[],
  ): Promise<LiveSession[]>;

  findByTeacherId(teacherId: string, query: LiveSessionListQuery): Promise<LiveSessionListResult>;

  findPublishedUpcoming(query: PublicLiveSessionQuery, now: Date): Promise<LiveSessionListResult>;

  findAll(query: AdminLiveSessionQuery): Promise<LiveSessionListResult>;

  findOverlappingSession(
    teacherId: string,
    scheduledStartAt: Date,
    scheduledEndAt: Date,
    excludeSessionId?: string,
  ): Promise<LiveSession | null>;

  updateEditableDetails(
    liveSessionId: string,
    teacherId: string,
    updates: LiveSessionEditableFields,
    expectedUpdatedAt: Date,
  ): Promise<LiveSession | null>;

  publish(
    liveSessionId: string,
    teacherId: string,
    publishedAt: Date,
    expectedUpdatedAt: Date,
  ): Promise<LiveSession | null>;

  start(
    liveSessionId: string,
    teacherId: string,
    expectedUpdatedAt: Date,
  ): Promise<LiveSession | null>;

  end(
    liveSessionId: string,
    teacherId: string,
    expectedUpdatedAt: Date,
  ): Promise<LiveSession | null>;

  // ============================================
  // REQUEST EARNINGS RELEASE
  // ============================================

  requestEarningsRelease(
    liveSessionId: string,
    teacherId: string,
    reason: string,
    expectedUpdatedAt: Date,
  ): Promise<LiveSession | null>;
}
