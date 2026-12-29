import mongoose, { Types } from "mongoose";

import { Payment, PaymentStatus } from "../../domain/entities/Payment";

import {
  IPaymentRepository,
  SubscriptionPaymentListResult,
} from "../../domain/repositories/paymentRepositories/IPaymentRepository";

import { RevenueSourceType } from "../../shared/enums/RevenueSourceType";

import { PaymentMethod } from "../../shared/enums/PaymentMethod";

import { BaseRepository } from "./BaseRepository";

import { PaymentDocument, PaymentModel } from "../database/models/PaymentModel";

import { PaymentPersistenceMapper } from "../mappers/PaymentPersistenceMapper";

import { MongoCourseCheckoutGuard } from "../services/MongoCourseCheckoutGuard";

import { RefundModel } from "../database/models/RefundModel";

import { RefundStatus } from "../../shared/enums/RefundStatus";

import { RefundDestination } from "../../shared/enums/RefundDestination";

export class MongoPaymentRepository
  extends BaseRepository<PaymentDocument>
  implements IPaymentRepository {
  constructor() {
    super(PaymentModel);
  }

  // ============================================
  // CREATE PAYMENT
  // ============================================

  async create(payment: Payment): Promise<Payment> {
    // ============================================
    // PREVENT NON-ATOMIC WALLET PAYMENT CREATION
    // ============================================

    if (payment.paymentMethod === PaymentMethod.WALLET) {
      throw new Error(
        "Wallet payments must be created through an atomic wallet purchase transaction",
      );
    }

    const documentData = PaymentPersistenceMapper.toPersistence(payment);

    // ============================================
    // CREATE GUARDED RAZORPAY COURSE PAYMENT
    // ============================================

    if (payment.sourceType === RevenueSourceType.COURSE) {
      const session = await mongoose.startSession();

      try {
        return await session.withTransaction(async (): Promise<Payment> => {
          // ============================================
          // ACQUIRE SHARED COURSE CHECKOUT GUARD
          // ============================================

          await MongoCourseCheckoutGuard.assertRazorpayCheckoutAllowed(
            payment.userId,

            payment.courseId,

            session,
          );

          // ============================================
          // CREATE RAZORPAY COURSE PAYMENT
          // ============================================

          const [document] = await PaymentModel.create([documentData], {
            session,
          });

          return PaymentPersistenceMapper.toDomain(document);
        });
      } finally {
        await session.endSession();
      }
    }

    // ============================================
    // PRESERVE OTHER PAYMENT CREATION FLOWS
    // ============================================

    const document = await this.createDocument(documentData);

    return PaymentPersistenceMapper.toDomain(document);
  }

  // ============================================
  // FIND PAYMENT BY ID
  // ============================================

  async findById(paymentId: string): Promise<Payment | null> {
    const document = await this.findByIdDocument(paymentId);

    if (!document) {
      return null;
    }

    return PaymentPersistenceMapper.toDomain(document);
  }

  // ============================================
  // FIND PAYMENT BY RAZORPAY ORDER ID
  // ============================================

  async findByRazorpayOrderId(orderId: string): Promise<Payment | null> {
    if (typeof orderId !== "string" || !orderId.trim()) {
      return null;
    }

    const document = await this.findOneDocument({
      razorpayOrderId: orderId,

      $or: [
        {
          paymentMethod: PaymentMethod.RAZORPAY,
        },
        {
          paymentMethod: {
            $exists: false,
          },
        },
      ],
    });

    if (!document) {
      return null;
    }

    return PaymentPersistenceMapper.toDomain(document);
  }

  // ============================================
  // FIND PAYMENT BY RAZORPAY PAYMENT ID
  // ============================================

  async findByRazorpayPaymentId(paymentId: string): Promise<Payment | null> {
    if (typeof paymentId !== "string" || !paymentId.trim()) {
      return null;
    }

    const document = await this.findOneDocument({
      razorpayPaymentId: paymentId,

      $or: [
        {
          paymentMethod: PaymentMethod.RAZORPAY,
        },
        {
          paymentMethod: {
            $exists: false,
          },
        },
      ],
    });

    if (!document) {
      return null;
    }

    return PaymentPersistenceMapper.toDomain(document);
  }

  // ============================================
  // FIND LIVE SESSION RESERVATION PAYMENT
  // ============================================

  async findByReservationAttemptId(reservationAttemptId: string): Promise<Payment | null> {
    const document = await this.findOneDocument({
      sourceType: RevenueSourceType.LIVE_CLASS,

      reservationAttemptId: reservationAttemptId.toLowerCase(),
    });

    if (!document) {
      return null;
    }

    return PaymentPersistenceMapper.toDomain(document);
  }

  // ============================================
  // FIND USER PAYMENT HISTORY
  // ============================================

  async findByUserId(userId: string): Promise<Payment[]> {
    const documents = await this.findManyDocuments({
      userId: new Types.ObjectId(userId),
    });

    return documents.map((document) => PaymentPersistenceMapper.toDomain(document));
  }

  // ============================================
  // UPDATE GATEWAY PAYMENT
  // ============================================

  async update(
    paymentId: string,

    payment: Partial<Payment>,
  ): Promise<Payment | null> {
    if (payment.paymentMethod === PaymentMethod.WALLET) {
      throw new Error("Wallet payments require a dedicated financial transaction");
    }

    const updateData = PaymentPersistenceMapper.toPersistenceUpdate(payment);

    const document = await this.findOneAndUpdateDocument(
      {
        _id: new Types.ObjectId(paymentId),

        $or: [
          {
            paymentMethod: PaymentMethod.RAZORPAY,
          },
          {
            paymentMethod: {
              $exists: false,
            },
          },
        ],
      },
      updateData,
    );

    if (!document) {
      return null;
    }

    return PaymentPersistenceMapper.toDomain(document);
  }

  // ============================================
  // CONDITIONAL GATEWAY PAYMENT STATUS UPDATE
  // ============================================

  async updateIfStatusMatches(
    paymentId: string,

    expectedStatus: PaymentStatus,

    payment: Partial<Payment>,
  ): Promise<Payment | null> {
    if (payment.paymentMethod === PaymentMethod.WALLET) {
      throw new Error("Wallet payments require a dedicated financial transaction");
    }

    const updateData = PaymentPersistenceMapper.toPersistenceUpdate(payment);

    const document = await this.findOneAndUpdateDocument(
      {
        _id: new Types.ObjectId(paymentId),

        status: expectedStatus,

        $or: [
          {
            paymentMethod: PaymentMethod.RAZORPAY,
          },
          {
            paymentMethod: {
              $exists: false,
            },
          },
        ],
      },
      updateData,
    );

    if (!document) {
      return null;
    }

    return PaymentPersistenceMapper.toDomain(document);
  }

// ============================================
// RECORD ABANDONED PAYMENT CAPTURE
// ============================================

async recordAbandonedCapture(
  paymentId: string,

  razorpayPaymentId: string,
): Promise<boolean> {
  // ============================================
  // VALIDATE PAYMENT IDENTITIES
  // ============================================

  if (
    !/^[a-f\d]{24}$/i.test(paymentId) ||
    !/^pay_[a-zA-Z0-9]+$/.test(razorpayPaymentId)
  ) {
    throw new Error(
      "Invalid abandoned payment capture identity",
    );
  }

  const session = await mongoose.startSession();

  try {
    return await session.withTransaction(
      async (): Promise<boolean> => {
        // ============================================
        // RECORD CAPTURED PAYMENT
        // ============================================

        const payment = await PaymentModel.findOneAndUpdate(
          {
            _id: new Types.ObjectId(paymentId),

            sourceType: {
              $in: [
                RevenueSourceType.COURSE,
                RevenueSourceType.SUBSCRIPTION,
              ],
            },

            status: PaymentStatus.ABANDONED,

            $and: [
              {
                $or: [
                  {
                    paymentMethod:
                      PaymentMethod.RAZORPAY,
                  },
                  {
                    paymentMethod: {
                      $exists: false,
                    },
                  },
                ],
              },
              {
                $or: [
                  {
                    razorpayPaymentId: {
                      $exists: false,
                    },
                  },
                  {
                    razorpayPaymentId,
                  },
                ],
              },
            ],
          },
          {
            $set: {
              razorpayPaymentId,

              failureReason:
                "Payment captured after checkout abandonment. Manual refund reconciliation required.",
            },
          },
          {
            returnDocument: "after",

            runValidators: true,

            session,
          },
        ).exec();

        if (!payment) {
          return false;
        }

        // ============================================
        // PRESERVE EXISTING COURSE PAYMENT BEHAVIOUR
        // ============================================

        if (
          payment.sourceType !==
          RevenueSourceType.SUBSCRIPTION
        ) {
          return true;
        }

        // ============================================
        // VALIDATE SUBSCRIPTION REFUND AMOUNT
        // ============================================

        if (
          !Number.isSafeInteger(payment.amount) ||
          payment.amount <= 0 ||
          payment.currency !== "INR"
        ) {
          throw new Error(
            "Invalid subscription refund amount",
          );
        }

        // ============================================
        // GENERATE STABLE REFUND REQUEST ID
        // ============================================

        const requestId =
          `subscription_abandoned_${payment._id.toString()}`;

        // ============================================
        // PREVENT DUPLICATE REFUND REQUESTS
        // ============================================

        const existingRefund = await RefundModel.findOne({
          paymentId: payment._id,
        })
          .session(session)
          .exec();

        if (existingRefund) {
          if (
            existingRefund.requestId !== requestId ||
            existingRefund.userId.toString() !==
              payment.userId.toString() ||
            existingRefund.amount !== payment.amount ||
            existingRefund.currency !== "INR" ||
            existingRefund.destination !==
              RefundDestination.RAZORPAY
          ) {
            throw new Error(
              "Existing subscription refund requires reconciliation",
            );
          }

          return true;
        }

        // ============================================
        // CREATE SUBSCRIPTION REFUND REQUEST
        // ============================================

        await RefundModel.create(
          [
            {
              paymentId: payment._id,

              userId: payment.userId,

              requestId,

              destination:
                RefundDestination.RAZORPAY,

              amount: payment.amount,

              currency: "INR",

              reason:
                "Subscription payment captured after checkout cancellation",

              status: RefundStatus.REQUESTED,

              requestedBy: payment.userId,

              requestedAt: new Date(),
            },
          ],
          {
            session,
          },
        );

        return true;
      },
    );
  } finally {
    await session.endSession();
  }
}

  // ============================================
  // ABANDON UNPAID SUBSCRIPTION PAYMENT
  // ============================================

  async abandonSubscriptionPayment(
    userId: string,

    paymentId: string,
  ): Promise<boolean> {
    const objectIdPattern = /^[a-f\d]{24}$/i;

    if (
      !objectIdPattern.test(userId) ||
      !objectIdPattern.test(paymentId)
    ) {
      throw new Error(
        "Invalid subscription payment identity",
      );
    }

    const result = await PaymentModel.updateOne(
      {
        _id: new Types.ObjectId(paymentId),

        userId: new Types.ObjectId(userId),

        sourceType:
          RevenueSourceType.SUBSCRIPTION,

        paymentMethod:
          PaymentMethod.RAZORPAY,

        status: {
          $in: [
            PaymentStatus.CREATED,

            PaymentStatus.PROCESSING,
          ],
        },

        razorpayPaymentId: {
          $exists: false,
        },
      },
      {
        $set: {
          status:
            PaymentStatus.ABANDONED,

          abandonedAt:
            new Date(),

          failureReason:
            "Subscription checkout cancelled by learner",
        },
      },
      {
        runValidators: true,
      },
    );

    return result.matchedCount === 1;
  }

  // ============================================
  // FIND SUBSCRIPTION PAYMENT HISTORY
  // ============================================

  async findSubscriptionPaymentsByUserId(
    userId: string,
    page: number,
    limit: number,
  ): Promise<SubscriptionPaymentListResult> {
    // ============================================
    // VALIDATE INPUT
    // ============================================

    if (
      !/^[a-f\d]{24}$/i.test(userId) ||
      !Number.isSafeInteger(page) ||
      page < 1 ||
      !Number.isSafeInteger(limit) ||
      limit < 1 ||
      limit > 100
    ) {
      throw new Error("Invalid subscription payment history query");
    }

    // ============================================
    // BUILD QUERY
    // ============================================

    const filter = {
      userId: new Types.ObjectId(userId),

      sourceType: RevenueSourceType.SUBSCRIPTION,
    };

    // ============================================
    // FETCH PAGINATED PAYMENTS
    // ============================================

    const [documents, total] = await Promise.all([
      PaymentModel.find(filter)
        .sort({
          createdAt: -1,
          _id: -1,
        })
        .skip((page - 1) * limit)
        .limit(limit)
        .exec(),

      PaymentModel.countDocuments(filter).exec(),
    ]);

    // ============================================
    // MAP SUBSCRIPTION PAYMENTS
    // ============================================

    const payments = documents.map((document) => {
      const payment = PaymentPersistenceMapper.toDomain(document);

      if (payment.sourceType !== RevenueSourceType.SUBSCRIPTION) {
        throw new Error("Invalid subscription payment record");
      }

      return payment;
    });

    return {
      payments,
      total,
    };
  }
}
