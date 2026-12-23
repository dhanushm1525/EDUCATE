import mongoose, { ClientSession } from "mongoose";

import { LiveSession } from "../../domain/entities/LiveSession";

import {
  ILiveSessionRepository,
  LiveSessionListQuery,
  PublicLiveSessionQuery,
  AdminLiveSessionQuery,
  LiveSessionListResult,
  LiveSessionEditableFields,
} from "../../domain/repositories/liveSessionRepositories/ILiveSessionRepository";

import { LiveSessionStatus } from "../../shared/enums/LiveSessionStatus";
import { LiveSessionCompletionStatus } from "../../shared/enums/LiveSessionCompletionStatus";

import { HttpStatusCode } from "../../shared/enums/HttpStatusCode";
import { AppError } from "../../shared/errors/AppError";

import { LiveSessionPolicy } from "../../domain/policies/LiveSessionPolicy";

import {
  LiveSessionModel,
  LiveSessionDocument,
} from "../database/models/LiveSessionModel";

import { LiveSessionBookingModel } from "../database/models/LiveSessionBookingModel";

import { LiveSessionPersistenceMapper } from "../mappers/LiveSessionPersistenceMapper";

import { IMongoLiveSessionScheduleGuard } from "../services/IMongoLiveSessionScheduleGuard";

import { CategoryModel } from "../database/models/CategoryModel";

import { CategoryStatus } from "../../shared/enums/CategoryStatus";

// ============================================
// LIVE SESSION FILTER
// ============================================

interface LiveSessionFilter {
  teacherId?: string;

  categoryId?:
  | string
  | {
    $in: string[];
  };

  status?:
  | LiveSessionStatus
  | {
    $in: LiveSessionStatus[];
  };

  completionStatus?: LiveSessionCompletionStatus;

  language?: string;

  scheduledStartAt?: {
    $gte?: Date;
    $gt?: Date;
    $lte?: Date;
    $lt?: Date;
  };

  scheduledEndAt?: {
    $gt?: Date;
  };

  price?: {
    $gte?: number;
    $lte?: number;
  };

  $or?: Array<{
    title?: RegExp;
    description?: RegExp;
  }>;

  $expr?: {
    $lt: [
      { $add: [string, string] },
      string,
    ];
  };
}

type LiveSessionSort = Record<string, 1 | -1>;

// ============================================
// MONGO LIVE SESSION REPOSITORY
// ============================================

export class MongoLiveSessionRepository
  implements ILiveSessionRepository {
  private static readonly SETTLEMENT_RECOVERY_DELAY_MS = 60_000;

  constructor(
    private readonly _scheduleGuard:
      IMongoLiveSessionScheduleGuard,
  ) { }

  // ============================================
  // CREATE
  // ============================================

  async create(
    session: LiveSession,
  ): Promise<LiveSession> {
    const document =
      await LiveSessionModel.create(
        LiveSessionPersistenceMapper.toPersistence(
          session,
        ),
      );

    return LiveSessionPersistenceMapper.toDomain(
      document,
    );
  }

  // ============================================
  // READ OPERATIONS
  // ============================================

  async findById(
    liveSessionId: string,
  ): Promise<LiveSession | null> {
    const document =
      await LiveSessionModel.findById(
        liveSessionId,
      );

    return this.toDomainOrNull(document);
  }

  async findByIds(
    liveSessionIds: string[],
  ): Promise<LiveSession[]> {
    if (liveSessionIds.length === 0) {
      return [];
    }

    const documents =
      await LiveSessionModel.find({
        _id: {
          $in: [...new Set(liveSessionIds)],
        },
      });

    return documents.map((document) =>
      LiveSessionPersistenceMapper.toDomain(
        document,
      ),
    );
  }

  async findByTeacherId(
    teacherId: string,
    query: LiveSessionListQuery,
  ): Promise<LiveSessionListResult> {
    const filter = this.buildListFilter(query);

    filter.teacherId = teacherId;

    return this.findPaginated(
      filter,

      query.page,

      query.limit,

      {
        scheduledStartAt: -1,

        _id: -1,
      },
    );
  }

  async findPublishedUpcoming(
    query: PublicLiveSessionQuery,
    now: Date,
  ): Promise<LiveSessionListResult> {
    // ============================================
    // BUILD PUBLIC FILTER
    // ============================================

    const filter =
      this.buildPublishedUpcomingFilter(
        query,

        now,
      );

    // ============================================
    // FIND ELIGIBLE ACTIVE CATEGORIES
    // ============================================

    const activeCategories =
      await CategoryModel.find({
        status: CategoryStatus.ACTIVE,

        ...(query.categoryId
          ? {
            _id: query.categoryId,
          }
          : {}),
      })
        .select("_id")
        .lean();

    const activeCategoryIds =
      activeCategories.map((category) =>
        category._id.toString(),
      );

    // ============================================
    // HANDLE NO ELIGIBLE CATEGORIES
    // ============================================

    if (activeCategoryIds.length === 0) {
      return {
        sessions: [],

        total: 0,
      };
    }

    // ============================================
    // APPLY CATEGORY ELIGIBILITY
    // ============================================

    filter.categoryId = {
      $in: activeCategoryIds,
    };

    // ============================================
    // BUILD SORT
    // ============================================

    const sort =
      this.buildPublishedUpcomingSort(
        query.sortBy,
      );

    // ============================================
    // FETCH PAGINATED RESULTS
    // ============================================

    return this.findPaginated(
      filter,

      query.page,

      query.limit,

      sort,
    );
  }

  async findAll(
    query: AdminLiveSessionQuery,
  ): Promise<LiveSessionListResult> {
    const filter = this.buildListFilter(query);

    if (query.teacherId) {
      filter.teacherId = query.teacherId;
    }

    return this.findPaginated(
      filter,

      query.page,

      query.limit,

      {
        createdAt: -1,

        _id: -1,
      },
    );
  }

  async findOverlappingSession(
    teacherId: string,
    scheduledStartAt: Date,
    scheduledEndAt: Date,
    excludeSessionId?: string,
  ): Promise<LiveSession | null> {
    const document =
      await this.findOverlappingDocument(
        teacherId,

        scheduledStartAt,

        scheduledEndAt,

        excludeSessionId,
      );

    return this.toDomainOrNull(document);
  }

  // ============================================
  // TRANSACTIONAL UPDATE
  // ============================================

  async updateEditableDetails(
    liveSessionId: string,
    teacherId: string,
    updates: LiveSessionEditableFields,
    expectedUpdatedAt: Date,
  ): Promise<LiveSession | null> {
    return this.executeSchedulingTransaction(
      teacherId,

      async (transactionSession) => {
        const currentDocument =
          await LiveSessionModel.findOne({
            _id: liveSessionId,

            teacherId,

            updatedAt: expectedUpdatedAt,

            status: {
              $in: [
                LiveSessionStatus.DRAFT,

                LiveSessionStatus.SCHEDULED,
              ],
            },

            reservedSeats: 0,

            confirmedSeats: 0,
          }).session(transactionSession);

        if (!currentDocument) {
          return null;
        }

        const hasBookingHistory =
          await LiveSessionBookingModel.exists({
            liveSessionId,
          }).session(transactionSession);

        if (hasBookingHistory) {
          return null;
        }

        const updateData =
          LiveSessionPersistenceMapper
            .toPersistenceUpdate(updates);

        if (
          Object.keys(updateData).length === 0
        ) {
          return LiveSessionPersistenceMapper
            .toDomain(currentDocument);
        }

        const candidateSession =
          this.buildUpdatedSession(
            currentDocument,

            updateData,
          );

        this.validateSchedulingCandidate(
          candidateSession,
        );

        await this.ensureActiveCategory(
          candidateSession.categoryId,

          transactionSession,
        );

        if (
          currentDocument.status ===
          LiveSessionStatus.SCHEDULED
        ) {
          await this.ensureNoScheduleConflict(
            candidateSession,

            liveSessionId,

            transactionSession,
          );
        }

        const now = new Date();

        if (
          candidateSession.scheduledStartAt
            .getTime() <= now.getTime()
        ) {
          throw new AppError(
            "Session must be scheduled for a future time",

            HttpStatusCode.CONFLICT,
          );
        }

        const document =
          await LiveSessionModel.findOneAndUpdate(
            {
              _id: liveSessionId,

              teacherId,

              updatedAt: expectedUpdatedAt,

              status: currentDocument.status,

              reservedSeats: 0,

              confirmedSeats: 0,
            },

            {
              $set: {
                ...updateData,

                updatedAt:
                  this.getNextUpdatedAt(
                    currentDocument.updatedAt,
                  ),
              },
            },

            {
              new: true,

              runValidators: true,

              timestamps: false,

              session: transactionSession,
            },
          );

        return this.toDomainOrNull(document);
      },
    );
  }

  // ============================================
  // TRANSACTIONAL PUBLICATION
  // ============================================

  async publish(
    liveSessionId: string,
    teacherId: string,
    publishedAt: Date,
    expectedUpdatedAt: Date,
  ): Promise<LiveSession | null> {
    return this.executeSchedulingTransaction(
      teacherId,

      async (transactionSession) => {
        const currentDocument =
          await LiveSessionModel.findOne({
            _id: liveSessionId,

            teacherId,

            status: LiveSessionStatus.DRAFT,

            updatedAt: expectedUpdatedAt,

            reservedSeats: 0,

            confirmedSeats: 0,

            scheduledStartAt: {
              $gt: publishedAt,
            },
          }).session(transactionSession);

        if (!currentDocument) {
          return null;
        }

        const currentSession =
          LiveSessionPersistenceMapper.toDomain(
            currentDocument,
          );

        await this.ensureActiveCategory(
          currentSession.categoryId,

          transactionSession,
        );

        this.validateSchedulingCandidate(
          currentSession,
        );

        await this.ensureNoScheduleConflict(
          currentSession,

          liveSessionId,

          transactionSession,
        );

        const actualPublishedAt = new Date();

        const document =
          await LiveSessionModel.findOneAndUpdate(
            {
              _id: liveSessionId,

              teacherId,

              status: LiveSessionStatus.DRAFT,

              updatedAt: expectedUpdatedAt,

              reservedSeats: 0,

              confirmedSeats: 0,

              scheduledStartAt: {
                $gt: actualPublishedAt,
              },
            },

            {
              $set: {
                status:
                  LiveSessionStatus.SCHEDULED,

                publishedAt: actualPublishedAt,

                updatedAt:
                  this.getNextUpdatedAt(
                    currentDocument.updatedAt,
                  ),
              },
            },

            {
              new: true,

              runValidators: true,

              timestamps: false,

              session: transactionSession,
            },
          );

        return this.toDomainOrNull(document);
      },
    );
  }

  // ============================================
  // TRANSACTION HELPERS
  // ============================================

  private async executeSchedulingTransaction<T>(
    teacherId: string,

    operation: (
      transactionSession: ClientSession,
    ) => Promise<T>,
  ): Promise<T> {
    await this._scheduleGuard.ensureExists(
      teacherId,
    );

    const transactionSession =
      await mongoose.startSession();

    try {
      return await transactionSession.withTransaction(
        async () => {
          await this._scheduleGuard.acquire(
            teacherId,

            transactionSession,
          );

          return operation(transactionSession);
        },

        {
          readConcern: {
            level: "snapshot",
          },

          writeConcern: {
            w: "majority",
          },

          readPreference: "primary",
        },
      );
    } finally {
      await transactionSession.endSession();
    }
  }

  private async findOverlappingDocument(
    teacherId: string,
    scheduledStartAt: Date,
    scheduledEndAt: Date,
    excludeSessionId?: string,
    transactionSession?: ClientSession,
  ): Promise<LiveSessionDocument | null> {
    const query = LiveSessionModel.findOne({
      teacherId,

      status: {
        $in: [
          LiveSessionStatus.SCHEDULED,

          LiveSessionStatus.LIVE,
        ],
      },

      scheduledStartAt: {
        $lt: scheduledEndAt,
      },

      scheduledEndAt: {
        $gt: scheduledStartAt,
      },

      ...(excludeSessionId
        ? {
          _id: {
            $ne: excludeSessionId,
          },
        }
        : {}),
    });

    if (transactionSession) {
      query.session(transactionSession);
    }

    return query.exec();
  }

  private async ensureNoScheduleConflict(
    session: LiveSession,
    excludeSessionId: string,
    transactionSession: ClientSession,
  ): Promise<void> {
    const overlappingDocument =
      await this.findOverlappingDocument(
        session.teacherId,

        session.scheduledStartAt,

        session.scheduledEndAt,

        excludeSessionId,

        transactionSession,
      );

    if (overlappingDocument) {
      throw new AppError(
        "Another live session overlaps with the selected schedule",

        HttpStatusCode.CONFLICT,
      );
    }
  }

  private buildUpdatedSession(
    currentDocument: LiveSessionDocument,

    updateData: LiveSessionEditableFields,
  ): LiveSession {
    const currentSession =
      LiveSessionPersistenceMapper.toDomain(
        currentDocument,
      );

    return {
      ...currentSession,

      ...updateData,
    };
  }

  private validateSchedulingCandidate(
    session: LiveSession,
  ): void {
    if (
      session.scheduledStartAt.getTime() <=
      Date.now()
    ) {
      throw new AppError(
        "Session must be scheduled for a future time",

        HttpStatusCode.CONFLICT,
      );
    }

    LiveSessionPolicy.validateForScheduling(
      session,
    );
  }

  private getNextUpdatedAt(
    previousUpdatedAt: Date,
  ): Date {
    return new Date(
      Math.max(
        Date.now(),

        previousUpdatedAt.getTime() + 1,
      ),
    );
  }

  // ============================================
  // FILTER & SORT BUILDERS
  // ============================================

  private buildListFilter(
    query: LiveSessionListQuery,
  ): LiveSessionFilter {
    const filter: LiveSessionFilter = {};

    this.applyTextSearch(
      filter,

      query.search,
    );

    if (query.categoryId) {
      filter.categoryId = query.categoryId;
    }

    if (query.status) {
      filter.status = query.status;
    }

    if (query.completionStatus) {
      filter.completionStatus =
        query.completionStatus;
    }

    this.applyScheduleDateRange(
      filter,

      query.scheduledFrom,

      query.scheduledTo,
    );

    return filter;
  }

  private buildPublishedUpcomingFilter(
    query: PublicLiveSessionQuery,
    now: Date,
  ): LiveSessionFilter {
    const filter: LiveSessionFilter = {
      status: LiveSessionStatus.SCHEDULED,

      scheduledStartAt: {
        $gt: now,
      },
    };

    this.applyTextSearch(
      filter,

      query.search,
    );

    if (query.categoryId) {
      filter.categoryId = query.categoryId;
    }

    if (query.language) {
      filter.language = query.language;
    }

    this.applyScheduleDateRange(
      filter,

      query.scheduledFrom,

      query.scheduledTo,
    );

    this.applyPriceRange(
      filter,

      query.minPrice,

      query.maxPrice,
    );

    if (query.availableSeatsOnly) {
      filter.$expr = {
        $lt: [
          {
            $add: [
              "$reservedSeats",

              "$confirmedSeats",
            ],
          },

          "$maxParticipants",
        ],
      };
    }

    return filter;
  }

  private buildPublishedUpcomingSort(
    sortBy: PublicLiveSessionQuery["sortBy"],
  ): LiveSessionSort {
    if (sortBy === "price_asc") {
      return {
        price: 1,

        scheduledStartAt: 1,

        _id: 1,
      };
    }

    if (sortBy === "price_desc") {
      return {
        price: -1,

        scheduledStartAt: 1,

        _id: 1,
      };
    }

    return {
      scheduledStartAt: 1,

      _id: 1,
    };
  }

  private applyTextSearch(
    filter: LiveSessionFilter,

    search?: string,
  ): void {
    if (!search?.trim()) {
      return;
    }

    const searchRegex =
      this.createSearchRegex(search);

    filter.$or = [
      {
        title: searchRegex,
      },

      {
        description: searchRegex,
      },
    ];
  }

  private applyScheduleDateRange(
    filter: LiveSessionFilter,
    scheduledFrom?: Date,
    scheduledTo?: Date,
  ): void {
    if (!scheduledFrom && !scheduledTo) {
      return;
    }

    filter.scheduledStartAt = {
      ...filter.scheduledStartAt,

      ...(scheduledFrom
        ? {
          $gte: scheduledFrom,
        }
        : {}),

      ...(scheduledTo
        ? {
          $lte: scheduledTo,
        }
        : {}),
    };
  }

  private applyPriceRange(
    filter: LiveSessionFilter,
    minPrice?: number,
    maxPrice?: number,
  ): void {
    if (
      minPrice === undefined &&
      maxPrice === undefined
    ) {
      return;
    }

    filter.price = {
      ...(minPrice !== undefined
        ? {
          $gte: minPrice,
        }
        : {}),

      ...(maxPrice !== undefined
        ? {
          $lte: maxPrice,
        }
        : {}),
    };
  }

  // ============================================
  // GENERAL HELPERS
  // ============================================

  private createSearchRegex(
    search: string,
  ): RegExp {
    const escapedSearch = search
      .trim()
      .replace(
        /[.*+?^${}()|[\]\\]/g,

        "\\$&",
      );

    return new RegExp(
      escapedSearch,

      "i",
    );
  }

  private toDomainOrNull(
    document: LiveSessionDocument | null,
  ): LiveSession | null {
    return document
      ? LiveSessionPersistenceMapper.toDomain(
        document,
      )
      : null;
  }

  private async findPaginated(
    filter: LiveSessionFilter,
    page: number,
    limit: number,
    sort: LiveSessionSort,
  ): Promise<LiveSessionListResult> {
    const skip = (page - 1) * limit;

    const [documents, total] =
      await Promise.all([
        LiveSessionModel.find(filter)
          .sort(sort)
          .skip(skip)
          .limit(limit),

        LiveSessionModel.countDocuments(
          filter,
        ),
      ]);

    return {
      sessions: documents.map((document) =>
        LiveSessionPersistenceMapper.toDomain(
          document,
        ),
      ),

      total,
    };
  }

  private async ensureActiveCategory(
    categoryId: string,

    transactionSession: ClientSession,
  ): Promise<void> {
    const category =
      await CategoryModel.findOne({
        _id: categoryId,

        status: CategoryStatus.ACTIVE,
      })
        .select("_id")
        .session(transactionSession)
        .lean();

    if (!category) {
      throw new AppError(
        "Selected category is currently unavailable",

        HttpStatusCode.CONFLICT,
      );
    }
  }

  // ============================================
  // START LIVE SESSION
  // ============================================

  async start(
    liveSessionId: string,
    teacherId: string,
    expectedUpdatedAt: Date,
  ): Promise<LiveSession | null> {
    return this.executeSchedulingTransaction(
      teacherId,

      async (transactionSession) => {
        // ============================================
        // FIND ELIGIBLE SESSION
        // ============================================

        const currentDocument =
          await LiveSessionModel.findOne({
            _id: liveSessionId,

            teacherId,

            status:
              LiveSessionStatus.SCHEDULED,

            updatedAt:
              expectedUpdatedAt,

            startedAt: {
              $exists: false,
            },

            endedAt: {
              $exists: false,
            },
          }).session(transactionSession);

        if (!currentDocument) {
          return null;
        }

        // ============================================
        // PREVENT SIMULTANEOUS LIVE SESSIONS
        // ============================================

        const existingLiveSession =
          await LiveSessionModel.exists({
            _id: {
              $ne: liveSessionId,
            },

            teacherId,

            status: LiveSessionStatus.LIVE,
          }).session(transactionSession);

        if (existingLiveSession) {
          throw new AppError(
            "You are already conducting another live session",

            HttpStatusCode.CONFLICT,
          );
        }

        // ============================================
        // VALIDATE ACTUAL START TIME
        // ============================================

        const now = new Date();

        if (
          now.getTime() <
          currentDocument.scheduledStartAt
            .getTime() ||

          now.getTime() >=
          currentDocument.scheduledEndAt
            .getTime()
        ) {
          throw new AppError(
            "Session can only be started during its scheduled time",

            HttpStatusCode.CONFLICT,
          );
        }

        // ============================================
        // ATOMIC SESSION STATUS TRANSITION
        // ============================================

        const document =
          await LiveSessionModel.findOneAndUpdate(
            {
              _id: liveSessionId,

              teacherId,

              status:
                LiveSessionStatus.SCHEDULED,

              updatedAt: expectedUpdatedAt,

              scheduledStartAt: {
                $lte: now,
              },

              scheduledEndAt: {
                $gt: now,
              },

              startedAt: {
                $exists: false,
              },

              endedAt: {
                $exists: false,
              },
            },

            {
              $set: {
                status: LiveSessionStatus.LIVE,

                startedAt: now,

                updatedAt:
                  this.getNextUpdatedAt(
                    currentDocument.updatedAt,
                  ),
              },
            },

            {
              new: true,

              runValidators: true,

              timestamps: false,

              session: transactionSession,
            },
          );

        return this.toDomainOrNull(document);
      },
    );
  }

  // ============================================
  // END LIVE SESSION
  // ============================================

  async end(
    liveSessionId: string,
    teacherId: string,
    expectedUpdatedAt: Date,
  ): Promise<LiveSession | null> {
    const now = new Date();

    // Register background settlement recovery
    // with a short grace period for immediate
    // classroom closure and settlement.

    const settlementRetryAfter = new Date(
      now.getTime() +
      MongoLiveSessionRepository
        .SETTLEMENT_RECOVERY_DELAY_MS,
    );

    // ============================================
    // ATOMIC SESSION COMPLETION
    // ============================================

    const document =
      await LiveSessionModel.findOneAndUpdate(
        {
          _id: liveSessionId,

          teacherId,

          status: LiveSessionStatus.LIVE,

          updatedAt: expectedUpdatedAt,

          startedAt: {
            $lte: now,
          },

          endedAt: {
            $exists: false,
          },

          completionStatus:
            LiveSessionCompletionStatus.NOT_EVALUATED,

          earningsReleasedAt: null,
        },

        {
          $set: {
            status:
              LiveSessionStatus.COMPLETED,

            endedAt: now,

            // Register settlement recovery
            // atomically with session completion.

            settlementRetryCount: 0,

            settlementRetryAfter,

            updatedAt:
              this.getNextUpdatedAt(
                expectedUpdatedAt,
              ),
          },

          $unset: {
            settlementLastAttemptAt: 1,

            settlementLastError: 1,

            settlementRetryClaimId: 1,
          },
        },

        {
          new: true,

          runValidators: true,

          timestamps: false,

          writeConcern: {
            w: "majority",
          },
        },
      );

    return this.toDomainOrNull(document);
  }

  // ============================================
  // REQUEST EARNINGS RELEASE
  // ============================================

  async requestEarningsRelease(
    liveSessionId: string,
    teacherId: string,
    reason: string,
    expectedUpdatedAt: Date,
  ): Promise<LiveSession | null> {
    const now = new Date();

    const document =
      await LiveSessionModel.findOneAndUpdate(
        {
          _id: liveSessionId,

          teacherId,

          status: LiveSessionStatus.COMPLETED,

          completionStatus:
            LiveSessionCompletionStatus.REVIEW_REQUIRED,

          updatedAt: expectedUpdatedAt,

          confirmedSeats: {
            $gt: 0,
          },

          earningsReleasedAt: null,

          earningsReleaseRequestReason: null,

          earningsReleaseRequestedAt: null,

          completionReviewedBy: null,

          completionReviewedAt: null,

          completionReviewReason: null,

          completionValidatedAt: null,
        },

        {
          $set: {
            earningsReleaseRequestReason:
              reason.trim(),

            earningsReleaseRequestedAt: now,

            updatedAt:
              this.getNextUpdatedAt(
                expectedUpdatedAt,
              ),
          },
        },

        {
          returnDocument: "after",

          runValidators: true,

          timestamps: false,

          writeConcern: {
            w: "majority",
          },
        },
      );

    return this.toDomainOrNull(document);
  }
}