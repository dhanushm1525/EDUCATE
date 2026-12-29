import { Subscription } from "../../domain/entities/Subscription";

import {
  ISubscriptionRepository,
  SubscriptionListQuery,
  SubscriptionListResult,
} from "../../domain/repositories/subscriptionRepositories/ISubscriptionRepository";

import {
  SubscriptionDocument,
  SubscriptionModel,
} from "../database/models/SubscriptionModel";

// ============================================
// SUBSCRIPTION REPOSITORY
// ============================================

export class MongoSubscriptionRepository
  implements ISubscriptionRepository
{
  // ============================================
  // FIND SUBSCRIPTION BY ID
  // ============================================

  async findById(
    subscriptionId: string,
  ): Promise<Subscription | null> {
    const document =
      await SubscriptionModel.findById(
        subscriptionId,
      ).exec();

    return document
      ? this.toDomain(document)
      : null;
  }

  // ============================================
  // FIND SUBSCRIPTION BY USER ID
  // ============================================

  async findByUserId(
    userId: string,
  ): Promise<Subscription | null> {
    const document =
      await SubscriptionModel.findOne({
        userId,
      }).exec();

    return document
      ? this.toDomain(document)
      : null;
  }

  // ============================================
  // FIND ALL SUBSCRIPTIONS
  // ============================================

  async findAll(
    query: SubscriptionListQuery,
  ): Promise<SubscriptionListResult> {
    const {
      page,

      limit,

      status,

      now,
    } = query;

    const skip = (page - 1) * limit;

    // ============================================
    // BUILD SUBSCRIPTION STATUS FILTER
    // ============================================

    const filter =
      status === "active"
        ? {
            startedAt: {
              $lte: now,
            },

            expiresAt: {
              $gt: now,
            },
          }
        : status === "expired"
          ? {
              expiresAt: {
                $lte: now,
              },
            }
          : {};

    // ============================================
    // RETRIEVE PAGINATED RESULTS
    // ============================================

    const [documents, total] =
      await Promise.all([
        SubscriptionModel.find(filter)
          .sort({
            updatedAt: -1,

            _id: -1,
          })
          .skip(skip)
          .limit(limit)
          .exec(),

        SubscriptionModel.countDocuments(
          filter,
        ).exec(),
      ]);

    return {
      subscriptions: documents.map(
        (document) => this.toDomain(document),
      ),

      total,
    };
  }

  // ============================================
  // MAP DOCUMENT TO DOMAIN ENTITY
  // ============================================

  private toDomain(
    document: SubscriptionDocument,
  ): Subscription {
    return {
      subscriptionId:
        document._id.toString(),

      userId:
        document.userId.toString(),

      latestPlanId:
        document.latestPlanId.toString(),

      startedAt:
        document.startedAt,

      expiresAt:
        document.expiresAt,

      lastPaymentId:
        document.lastPaymentId.toString(),

      createdAt:
        document.createdAt,

      updatedAt:
        document.updatedAt,
    };
  }
}