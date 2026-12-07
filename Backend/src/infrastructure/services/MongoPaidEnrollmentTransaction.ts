
import mongoose from "mongoose";

import {
  CompletePaidEnrollmentInput,
  CompletePaidEnrollmentResult,
  IPaidEnrollmentTransaction,
} from "../../application/interfaces/services/IPaidEnrollmentTransaction";

import { EnrollmentStatus } from "../../domain/entities/Enrollment";

import { PaymentStatus } from "../../domain/entities/Payment";
import { CourseStatus } from "../../shared/enums/CourseStatus";

import { PaymentModel } from "../database/models/PaymentModel";
import { EnrollmentModel } from "../database/models/EnrollmentModel";
import { CourseModel } from "../database/models/CourseModel";

import { PaymentPersistenceMapper } from "../mappers/PaymentPersistenceMapper";
import { EnrollmentPersistenceMapper } from "../mappers/EnrollmentPersistenceMapper";

export class MongoPaidEnrollmentTransaction
  implements IPaidEnrollmentTransaction
{
  async execute(
    input: CompletePaidEnrollmentInput,
  ): Promise<CompletePaidEnrollmentResult> {
    const session = await mongoose.startSession();

    let result: CompletePaidEnrollmentResult | null = null;

    try {
      await session.withTransaction(async () => {
        const paymentDocument = await PaymentModel.findById(
          input.paymentRecordId,
        ).session(session);

        if (!paymentDocument) {
          throw new Error("Payment record not found");
        }

        if (
          paymentDocument.userId.toString() !== input.userId ||
          paymentDocument.courseId.toString() !== input.courseId
        ) {
          throw new Error("Payment ownership or course mismatch");
        }

        // Idempotency: a completed payment must never increment
        // the course student count again.
        if (paymentDocument.status === PaymentStatus.PAID) {
          if (
            paymentDocument.razorpayPaymentId !== input.razorpayPaymentId
          ) {
            throw new Error("Payment was completed with another payment ID");
          }

          const existingEnrollment = await EnrollmentModel.findOne({
            userId: input.userId,
            courseId: input.courseId,
          }).session(session);

          if (
            !existingEnrollment ||
            existingEnrollment.status !== EnrollmentStatus.ACTIVE
          ) {
            throw new Error(
              "Paid payment exists without an active enrollment",
            );
          }

          result = {
            payment: PaymentPersistenceMapper.toDomain(paymentDocument),
            enrollment:
              EnrollmentPersistenceMapper.toDomain(existingEnrollment),
            alreadyCompleted: true,
          };

          return;
        }

        if (
          paymentDocument.status !== PaymentStatus.CREATED &&
          paymentDocument.status !== PaymentStatus.PROCESSING
        ) {
          throw new Error("Payment is not eligible for completion");
        }

        const courseDocument = await CourseModel.findOne({
          _id: input.courseId,
          status: CourseStatus.PUBLISHED,
        }).session(session);

        if (!courseDocument) {
          throw new Error("Course is not available for enrollment");
        }

        const existingEnrollment = await EnrollmentModel.findOne({
          userId: input.userId,
          courseId: input.courseId,
        }).session(session);

        let enrollmentDocument;
        let shouldIncrementStudentCount = false;

        if (existingEnrollment) {
          if (existingEnrollment.status === EnrollmentStatus.ACTIVE) {
            enrollmentDocument = existingEnrollment;
          } else {
            enrollmentDocument = await EnrollmentModel.findOneAndUpdate(
              { _id: existingEnrollment._id },
              {
                $set: {
                  status: EnrollmentStatus.ACTIVE,
                  enrolledAt: new Date(),
                },
              },
              {
                new: true,
                runValidators: true,
                session,
              },
            );

            if (!enrollmentDocument) {
              throw new Error("Failed to activate enrollment");
            }

            shouldIncrementStudentCount = true;
          }
        } else {
          const [createdEnrollment] = await EnrollmentModel.create(
            [
              {
                userId: input.userId,
                courseId: input.courseId,
                status: EnrollmentStatus.ACTIVE,
                enrolledAt: new Date(),
              },
            ],
            { session },
          );

          enrollmentDocument = createdEnrollment;
          shouldIncrementStudentCount = true;
        }

        if (shouldIncrementStudentCount) {
          const updatedCourse = await CourseModel.findByIdAndUpdate(
            input.courseId,
            { $inc: { totalStudents: 1 } },
            { new: true, session },
          );

          if (!updatedCourse) {
            throw new Error("Failed to update course student count");
          }
        }

        const updatedPayment = await PaymentModel.findOneAndUpdate(
          {
            _id: input.paymentRecordId,
            status: {
              $in: [PaymentStatus.CREATED, PaymentStatus.PROCESSING],
            },
          },
          {
            $set: {
              status: PaymentStatus.PAID,
              razorpayPaymentId: input.razorpayPaymentId,
              paidAt: new Date(),
            },
          },
          {
            new: true,
            runValidators: true,
            session,
          },
        );

        if (!updatedPayment) {
          throw new Error("Failed to complete payment record");
        }

        result = {
          payment: PaymentPersistenceMapper.toDomain(updatedPayment),
          enrollment: EnrollmentPersistenceMapper.toDomain(
            enrollmentDocument,
          ),
          alreadyCompleted: false,
        };
      });

      if (!result) {
        throw new Error("Paid enrollment transaction did not complete");
      }

      return result;
    } finally {
      await session.endSession();
    }
  }
}
