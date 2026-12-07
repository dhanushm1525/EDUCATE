
import { Payment, PaymentStatus } from "../../../domain/entities/Payment";
import { EnrollmentStatus } from "../../../domain/entities/Enrollment";

import { ICourseRepository } from "../../../domain/repositories/courseRepositories/ICourseRepository";
import { IEnrollmentRepository } from "../../../domain/repositories/courseRepositories/IEnrollmentRepository";
import { IPaymentRepository } from "../../../domain/repositories/paymentRepositories/IPaymentRepository";

import { IPaymentGateway } from "../../interfaces/services/IPaymentGateway";
import {
  CreatePaymentOrderResult,
  ICreatePaymentOrderUseCase,
} from "../../interfaces/payment/ICreatePaymentOrderUseCase";

import { CourseStatus } from "../../../shared/enums/CourseStatus";
import { AppError } from "../../../shared/errors/AppError";
import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class CreatePaymentOrderUseCase
  implements ICreatePaymentOrderUseCase
{
  constructor(
    private readonly _courseRepository: ICourseRepository,
    private readonly _enrollmentRepository: IEnrollmentRepository,
    private readonly _paymentRepository: IPaymentRepository,
    private readonly _paymentGateway: IPaymentGateway,
    private readonly _razorpayKeyId: string,
  ) {}

  async execute(
    userId: string,
    courseId: string,
  ): Promise<CreatePaymentOrderResult> {
    // 1. Validate IDs.
    const objectIdPattern = /^[a-f\d]{24}$/i;

    if (!objectIdPattern.test(userId) || !objectIdPattern.test(courseId)) {
      throw new AppError(
        "Invalid user ID or course ID",
        HttpStatusCode.BAD_REQUEST,
      );
    }

    // 2. Find the published course.
    const course = await this._courseRepository.findPublishedById(courseId);

    if (!course || course.status !== CourseStatus.PUBLISHED) {
      throw new AppError(
        "Course is not available for purchase",
        HttpStatusCode.NOT_FOUND,
      );
    }

    // 3. Prevent purchasing own course.
    if (course.teacherId === userId) {
      throw new AppError(
        "You cannot purchase your own course",
        HttpStatusCode.FORBIDDEN,
      );
    }

    // 4. Only paid courses should use Razorpay.
    if (!Number.isFinite(course.finalPrice) || course.finalPrice <= 0) {
      throw new AppError(
        "This course is free. Use free enrollment instead.",
        HttpStatusCode.BAD_REQUEST,
      );
    }

    // 5. Prevent duplicate or conflicting enrollment.
    const existingEnrollment =
      await this._enrollmentRepository.findByUserAndCourse(
        userId,
        courseId,
      );

    if (existingEnrollment?.status === EnrollmentStatus.ACTIVE) {
      throw new AppError(
        "You are already enrolled in this course",
        HttpStatusCode.CONFLICT,
      );
    }

    if (existingEnrollment?.status === EnrollmentStatus.PENDING) {
      throw new AppError(
        "An enrollment for this course is already pending",
        HttpStatusCode.CONFLICT,
      );
    }

    // 6. Convert rupees to paise.
    const amount = Math.round(course.finalPrice * 100);

    if (!Number.isSafeInteger(amount) || amount <= 0) {
      throw new AppError(
        "Invalid course price",
        HttpStatusCode.BAD_REQUEST,
      );
    }

    const currency = "INR";

    // 7. Create Razorpay order.
    const receipt = `course_${courseId}_${Date.now()}`;

    const razorpayOrder = await this._paymentGateway.createOrder(
      amount,
      currency,
      receipt,
    );

    // 8. Persist our payment record.
    const now = new Date();

    const payment: Payment = {
      userId,
      courseId,
      razorpayOrderId: razorpayOrder.id,
      amount: razorpayOrder.amount,
      currency: razorpayOrder.currency,
      status: PaymentStatus.CREATED,
      createdAt: now,
      updatedAt: now,
    };

    const savedPayment = await this._paymentRepository.create(payment);

    return {
      payment: savedPayment,
      razorpayOrderId: razorpayOrder.id,
      razorpayKeyId: this._razorpayKeyId,
      amount: razorpayOrder.amount,
      currency: razorpayOrder.currency,
    };
  }
}
