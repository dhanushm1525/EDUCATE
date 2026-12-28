import mongoose, { Types } from "mongoose";

import {
  Payment,
  PaymentStatus,
} from "../../domain/entities/Payment";

import { IPaymentRepository } from "../../domain/repositories/paymentRepositories/IPaymentRepository";

import { RevenueSourceType } from "../../shared/enums/RevenueSourceType";

import { PaymentMethod } from "../../shared/enums/PaymentMethod";

import { BaseRepository } from "./BaseRepository";

import {
  PaymentDocument,
  PaymentModel,
} from "../database/models/PaymentModel";

import { PaymentPersistenceMapper } from "../mappers/PaymentPersistenceMapper";

import { MongoCourseCheckoutGuard } from "../services/MongoCourseCheckoutGuard";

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

    if (
      payment.paymentMethod === PaymentMethod.WALLET
    ) {
      throw new Error(
        "Wallet payments must be created through an atomic wallet purchase transaction",
      );
    }

    const documentData =
      PaymentPersistenceMapper.toPersistence(
        payment,
      );

    // ============================================
    // CREATE GUARDED RAZORPAY COURSE PAYMENT
    // ============================================

    if (
      payment.sourceType === RevenueSourceType.COURSE
    ) {
      const session =
        await mongoose.startSession();

      try {
        return await session.withTransaction(
          async (): Promise<Payment> => {
            // ============================================
            // ACQUIRE SHARED COURSE CHECKOUT GUARD
            // ============================================

            await MongoCourseCheckoutGuard
              .assertRazorpayCheckoutAllowed(
                payment.userId,

                payment.courseId,

                session,
              );

            // ============================================
            // CREATE RAZORPAY COURSE PAYMENT
            // ============================================

            const [document] =
              await PaymentModel.create(
                [
                  documentData,
                ],
                {
                  session,
                },
              );

            return PaymentPersistenceMapper.toDomain(
              document,
            );
          },
        );
      } finally {
        await session.endSession();
      }
    }

    // ============================================
    // PRESERVE OTHER PAYMENT CREATION FLOWS
    // ============================================

    const document =
      await this.createDocument(
        documentData,
      );

    return PaymentPersistenceMapper.toDomain(
      document,
    );
  }

  // ============================================
  // FIND PAYMENT BY ID
  // ============================================

  async findById(
    paymentId: string,
  ): Promise<Payment | null> {
    const document =
      await this.findByIdDocument(
        paymentId,
      );

    if (!document) {
      return null;
    }

    return PaymentPersistenceMapper.toDomain(
      document,
    );
  }

  // ============================================
  // FIND PAYMENT BY RAZORPAY ORDER ID
  // ============================================

  async findByRazorpayOrderId(
    orderId: string,
  ): Promise<Payment | null> {
    if (
      typeof orderId !== "string" ||
      !orderId.trim()
    ) {
      return null;
    }

    const document =
      await this.findOneDocument({
        razorpayOrderId: orderId,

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
      });

    if (!document) {
      return null;
    }

    return PaymentPersistenceMapper.toDomain(
      document,
    );
  }

  // ============================================
  // FIND PAYMENT BY RAZORPAY PAYMENT ID
  // ============================================

  async findByRazorpayPaymentId(
    paymentId: string,
  ): Promise<Payment | null> {
    if (
      typeof paymentId !== "string" ||
      !paymentId.trim()
    ) {
      return null;
    }

    const document =
      await this.findOneDocument({
        razorpayPaymentId: paymentId,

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
      });

    if (!document) {
      return null;
    }

    return PaymentPersistenceMapper.toDomain(
      document,
    );
  }

  // ============================================
  // FIND LIVE SESSION RESERVATION PAYMENT
  // ============================================

  async findByReservationAttemptId(
    reservationAttemptId: string,
  ): Promise<Payment | null> {
    const document =
      await this.findOneDocument({
        sourceType:
          RevenueSourceType.LIVE_CLASS,

        reservationAttemptId:
          reservationAttemptId.toLowerCase(),
      });

    if (!document) {
      return null;
    }

    return PaymentPersistenceMapper.toDomain(
      document,
    );
  }

  // ============================================
  // FIND USER PAYMENT HISTORY
  // ============================================

  async findByUserId(
    userId: string,
  ): Promise<Payment[]> {
    const documents =
      await this.findManyDocuments({
        userId:
          new Types.ObjectId(userId),
      });

    return documents.map(
      (document) =>
        PaymentPersistenceMapper.toDomain(
          document,
        ),
    );
  }

  // ============================================
  // UPDATE GATEWAY PAYMENT
  // ============================================

  async update(
    paymentId: string,

    payment: Partial<Payment>,
  ): Promise<Payment | null> {
    if (
      payment.paymentMethod === PaymentMethod.WALLET
    ) {
      throw new Error(
        "Wallet payments require a dedicated financial transaction",
      );
    }

    const updateData =
      PaymentPersistenceMapper.toPersistenceUpdate(
        payment,
      );

    const document =
      await this.findOneAndUpdateDocument(
        {
          _id:
            new Types.ObjectId(paymentId),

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
        updateData,
      );

    if (!document) {
      return null;
    }

    return PaymentPersistenceMapper.toDomain(
      document,
    );
  }

  // ============================================
  // CONDITIONAL GATEWAY PAYMENT STATUS UPDATE
  // ============================================

  async updateIfStatusMatches(
    paymentId: string,

    expectedStatus: PaymentStatus,

    payment: Partial<Payment>,
  ): Promise<Payment | null> {
    if (
      payment.paymentMethod === PaymentMethod.WALLET
    ) {
      throw new Error(
        "Wallet payments require a dedicated financial transaction",
      );
    }

    const updateData =
      PaymentPersistenceMapper.toPersistenceUpdate(
        payment,
      );

    const document =
      await this.findOneAndUpdateDocument(
        {
          _id:
            new Types.ObjectId(paymentId),

          status:
            expectedStatus,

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
        updateData,
      );

    if (!document) {
      return null;
    }

    return PaymentPersistenceMapper.toDomain(
      document,
    );
  }

  // ============================================
  // RECORD LATE CAPTURE FOR ABANDONED PAYMENT
  // ============================================

  async recordAbandonedCapture(
    paymentId: string,

    razorpayPaymentId: string,
  ): Promise<boolean> {
    if (
      !/^[a-f\d]{24}$/i.test(paymentId) ||
      !/^pay_[a-zA-Z0-9]+$/.test(razorpayPaymentId)
    ) {
      throw new Error(
        "Invalid abandoned payment capture identity",
      );
    }

    const result = await PaymentModel.updateOne(
      {
        _id: new Types.ObjectId(paymentId),

        sourceType:
          RevenueSourceType.COURSE,

        status:
          PaymentStatus.ABANDONED,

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
        runValidators: true,
      },
    );

    return result.matchedCount === 1;
  }
}