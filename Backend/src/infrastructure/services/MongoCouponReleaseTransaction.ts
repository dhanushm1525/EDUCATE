import mongoose, { ClientSession } from "mongoose";

import {
  ICouponReleaseTransaction,
  ReleaseCouponInput,
  ReleaseCouponResult,
} from "../../application/interfaces/services/ICouponReleaseTransaction";

import { CouponRedemptionStatus } from "../../shared/enums/CouponRedemptionStatus";
import { RevenueSourceType } from "../../shared/enums/RevenueSourceType";
import { PaymentMethod } from "../../shared/enums/PaymentMethod";

import { PaymentStatus } from "../../domain/entities/Payment";

import { CouponModel } from "../database/models/CouponModel";
import { CouponRedemptionModel } from "../database/models/CouponRedemptionModel";

import {
  PaymentDocument,
  PaymentModel,
} from "../database/models/PaymentModel";

import { AppError } from "../../shared/errors/AppError";
import { HttpStatusCode } from "../../shared/enums/HttpStatusCode";

export class MongoCouponReleaseTransaction
  implements ICouponReleaseTransaction {
  // ============================================
  // RELEASE UNLINKED COUPON RESERVATION
  // ============================================

  async execute(
    input: ReleaseCouponInput,
  ): Promise<ReleaseCouponResult> {
    const session = await mongoose.startSession();

    try {
      return await session.withTransaction(
        async (): Promise<ReleaseCouponResult> => {
          return this.releaseReservation(
            input.redemptionId,
            session,
          );
        },
      );
    } finally {
      await session.endSession();
    }
  }

  // ============================================
  // RELEASE ABANDONED PAYMENT COUPON
  // ============================================

  async releaseForAbandonedPayment(
    paymentRecordId: string,
    session: ClientSession,
  ): Promise<ReleaseCouponResult | null> {
    if (!session.inTransaction()) {
      throw new Error(
        "Coupon release requires an active database transaction",
      );
    }

    const payment = await PaymentModel.findById(
      paymentRecordId,
    )
      .session(session)
      .exec();

    if (
      !payment ||
      payment.sourceType !== RevenueSourceType.COURSE ||
      payment.paymentMethod === PaymentMethod.WALLET ||
      payment.status !== PaymentStatus.ABANDONED
    ) {
      throw new AppError(
        "Payment is not eligible for coupon release",
        HttpStatusCode.CONFLICT,
      );
    }

    // Payment has no associated coupon.

    if (
      !payment.couponId &&
      !payment.couponRedemptionId
    ) {
      return null;
    }

    if (
      !payment.couponId ||
      !payment.couponRedemptionId
    ) {
      throw new Error(
        "Incomplete payment coupon references",
      );
    }

    return this.releaseReservation(
      payment.couponRedemptionId.toString(),
      session,
      payment,
    );
  }

  // ============================================
  // SHARED COUPON RELEASE LOGIC
  // ============================================

  private async releaseReservation(
    redemptionId: string,
    session: ClientSession,
    linkedPayment?: PaymentDocument,
  ): Promise<ReleaseCouponResult> {
    // ============================================
    // FIND RESERVATION
    // ============================================

    const redemption =
      await CouponRedemptionModel.findById(
        redemptionId,
      )
        .session(session)
        .exec();

    if (!redemption) {
      throw new AppError(
        "Coupon reservation not found",
        HttpStatusCode.NOT_FOUND,
      );
    }

    // ============================================
    // VALIDATE PAYMENT LINK
    // ============================================

    if (linkedPayment) {
      if (
        redemption.paymentId?.toString() !==
        linkedPayment._id.toString() ||
        redemption.couponId.toString() !==
        linkedPayment.couponId?.toString() ||
        redemption.userId.toString() !==
        linkedPayment.userId.toString() ||
        redemption.courseId.toString() !==
        linkedPayment.courseId?.toString()
      ) {
        throw new AppError(
          "Coupon reservation does not match the abandoned payment",
          HttpStatusCode.CONFLICT,
        );
      }
    } else if (redemption.paymentId) {
      throw new AppError(
        "Payment-linked reservations require reconciliation",
        HttpStatusCode.CONFLICT,
      );
    }

    // ============================================
    // IDEMPOTENCY CHECK
    // ============================================

    if (
      redemption.status ===
      CouponRedemptionStatus.RELEASED
    ) {
      return {
        redemptionId: redemption._id.toString(),

        alreadyReleased: true,
      };
    }

    // ============================================
    // VALIDATE RESERVATION STATUS
    // ============================================

    if (
      redemption.status !==
      CouponRedemptionStatus.RESERVED
    ) {
      throw new AppError(
        "Only reserved coupons can be released",
        HttpStatusCode.CONFLICT,
      );
    }

    // ============================================
    // MARK RESERVATION AS RELEASED
    // ============================================

    const releasedRedemption =
      await CouponRedemptionModel.findOneAndUpdate(
        {
          _id: redemption._id,

          status:
            CouponRedemptionStatus.RESERVED,

          paymentId: linkedPayment
            ? linkedPayment._id
            : { $exists: false },
        },
        {
          $set: {
            status:
              CouponRedemptionStatus.RELEASED,

            releasedAt: new Date(),
          },
        },
        {
          new: true,

          runValidators: true,

          session,
        },
      );

    if (!releasedRedemption) {
      throw new AppError(
        "Coupon reservation has changed",
        HttpStatusCode.CONFLICT,
      );
    }

    // ============================================
    // RESTORE COUPON AVAILABILITY
    // ============================================

    const updatedCoupon =
      await CouponModel.findOneAndUpdate(
        {
          _id: redemption.couponId,

          reservedCount: {
            $gt: 0,
          },
        },
        {
          $inc: {
            reservedCount: -1,

            version: 1,
          },
        },
        {
          new: true,

          runValidators: true,

          session,
        },
      );

    if (!updatedCoupon) {
      throw new Error(
        "Failed to restore coupon availability",
      );
    }

    // ============================================
    // RETURN RESULT
    // ============================================

    return {
      redemptionId:
        releasedRedemption._id.toString(),

      alreadyReleased: false,
    };
  }
}