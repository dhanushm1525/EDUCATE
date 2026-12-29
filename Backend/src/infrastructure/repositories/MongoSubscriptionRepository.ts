import { Subscription } from "../../domain/entities/Subscription";

import { ISubscriptionRepository } from "../../domain/repositories/subscriptionRepositories/ISubscriptionRepository";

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
  // MAP DOCUMENT TO DOMAIN ENTITY
  // ============================================

  private toDomain(
    document: SubscriptionDocument,
  ): Subscription {
    return {
      subscriptionId: document._id.toString(),

      userId: document.userId.toString(),

      latestPlanId:
        document.latestPlanId.toString(),

      startedAt: document.startedAt,

      expiresAt: document.expiresAt,

      lastPaymentId:
        document.lastPaymentId.toString(),

      createdAt: document.createdAt,

      updatedAt: document.updatedAt,
    };
  }
}