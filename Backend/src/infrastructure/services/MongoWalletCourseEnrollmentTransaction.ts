import mongoose, { ClientSession, Types } from "mongoose";

import {
    IWalletCourseEnrollmentTransaction,
    WalletCourseEnrollmentInput,
    WalletCourseEnrollmentResult,
    ExistingCoursePaymentError,
} from "../../application/interfaces/services/IWalletCourseEnrollmentTransaction";

import { IUnifiedWalletPurchaseTransaction } from "../../application/interfaces/services/IUnifiedWalletPurchaseTransaction";

import { IWalletCouponRedemptionTransaction } from "../../application/interfaces/services/IWalletCouponRedemptionTransaction";

import { IMongoTeacherEarningTransaction } from "./IMongoTeacherEarningTransaction";

import { MongoCourseCheckoutGuard } from "./MongoCourseCheckoutGuard";

import { PaymentStatus } from "../../domain/entities/Payment";

import { EnrollmentStatus } from "../../domain/entities/Enrollment";

import { PaymentAmountPolicy } from "../../domain/policies/PaymentAmountPolicy";

import { WalletPurchasePolicy } from "../../domain/policies/WalletPurchasePolicy";

import { CouponPolicy } from "../../domain/policies/CouponPolicy";

import { CourseStatus } from "../../shared/enums/CourseStatus";

import { PaymentMethod } from "../../shared/enums/PaymentMethod";

import { RevenueSourceType } from "../../shared/enums/RevenueSourceType";

import { EarningStatus } from "../../shared/enums/EarningStatus";

import { StudentWalletTransactionType } from "../../shared/enums/StudentWalletTransactionType";

import { WalletTransactionType } from "../../shared/enums/WalletTransactionType";

import { CouponRedemptionStatus } from "../../shared/enums/CouponRedemptionStatus";

import { UserStatus } from "../../shared/enums/UserStatus";

import { UserRole } from "../../shared/enums/UserRole";

import {
    PaymentDocument,
    PaymentModel,
} from "../database/models/PaymentModel";

import { CourseModel } from "../database/models/CourseModel";

import { EnrollmentModel } from "../database/models/EnrollmentModel";

import { WishlistModel } from "../database/models/WishlistModel";

import { UserModel } from "../database/models/UserModel";

import { StudentWalletTransactionModel } from "../database/models/StudentWalletTransactionModel";

import { WalletTransactionModel } from "../database/models/WalletTransactionModel";

import { CouponRedemptionModel } from "../database/models/CouponRedemptionModel";

import { PaymentPersistenceMapper } from "../mappers/PaymentPersistenceMapper";

import { EnrollmentPersistenceMapper } from "../mappers/EnrollmentPersistenceMapper";

import { AppError } from "../../shared/errors/AppError";

import { HttpStatusCode } from "../../shared/enums/HttpStatusCode";

export class MongoWalletCourseEnrollmentTransaction
    implements IWalletCourseEnrollmentTransaction {
    constructor(
        private readonly _unifiedWalletPurchaseTransaction:
            IUnifiedWalletPurchaseTransaction<ClientSession>,

        private readonly _walletCouponRedemptionTransaction:
            IWalletCouponRedemptionTransaction<ClientSession>,

        private readonly _teacherEarningTransaction:
            IMongoTeacherEarningTransaction,
    ) { }

    // ============================================
    // EXECUTE WALLET COURSE ENROLLMENT
    // ============================================

    async execute(
        input: WalletCourseEnrollmentInput,
    ): Promise<WalletCourseEnrollmentResult> {
        this.validateInput(input);

        const userId = input.userId.toLowerCase();

        const courseId = input.courseId.toLowerCase();

        const requestId = input.requestId.toLowerCase();

        const couponCode =
            input.couponCode === undefined
                ? undefined
                : CouponPolicy.normalizeCode(input.couponCode);

        const session = await mongoose.startSession();

        // Generate one payment identity for this transaction.

        const paymentId = new Types.ObjectId();

        try {
            return await session.withTransaction(
                async (): Promise<WalletCourseEnrollmentResult> => {
                    // ============================================
                    // ACQUIRE COURSE CHECKOUT GUARD
                    // ============================================

                    await MongoCourseCheckoutGuard.acquire(
                        userId,
                        courseId,
                        session,
                    );

                    // ============================================
                    // VALIDATE PURCHASER
                    // ============================================

                    const user =
                        await UserModel.findById(userId)
                            .session(session)
                            .exec();

                    if (!user) {
                        throw new AppError(
                            "User not found",
                            HttpStatusCode.NOT_FOUND,
                        );
                    }

                    if (
                        user.status !== UserStatus.ACTIVE ||
                        !user.isVerified
                    ) {
                        throw new AppError(
                            "Your account is not eligible for purchases",
                            HttpStatusCode.FORBIDDEN,
                        );
                    }

                    WalletPurchasePolicy.validateRole(user.role);

                    // ============================================
                    // CHECK EXISTING PURCHASE REQUEST
                    // ============================================

                    const existingPayment =
                        await PaymentModel.findOne({
                            userId,

                            walletRequestId: requestId,
                        })
                            .session(session)
                            .exec();

                    if (existingPayment) {
                        return this.getCompletedPurchase(
                            existingPayment,
                            userId,
                            courseId,
                            couponCode,
                            input.expectedAmount,
                            session,
                        );
                    }

                    // ============================================
                    // FIND PUBLISHED COURSE
                    // ============================================

                    const course =
                        await CourseModel.findOne({
                            _id: courseId,

                            status: CourseStatus.PUBLISHED,
                        })
                            .session(session)
                            .exec();

                    if (!course) {
                        throw new AppError(
                            "Course is not available for purchase",
                            HttpStatusCode.NOT_FOUND,
                        );
                    }

                    // ============================================
                    // PREVENT SELF PURCHASE
                    // ============================================

                    const teacherId =
                        course.teacherId.toString();

                    if (teacherId === userId) {
                        throw new AppError(
                            "You cannot purchase your own course",
                            HttpStatusCode.FORBIDDEN,
                        );
                    }

                    // ============================================
                    // VALIDATE COURSE TEACHER
                    // ============================================

                    const teacher =
                        await UserModel.findById(teacherId)
                            .session(session)
                            .exec();

                    if (
                        !teacher ||
                        teacher.role !== UserRole.TEACHER ||
                        teacher.status !== UserStatus.ACTIVE
                    ) {
                        throw new AppError(
                            "Course is currently unavailable for purchase",
                            HttpStatusCode.CONFLICT,
                        );
                    }

                    // ============================================
                    // VALIDATE COURSE PRICE
                    // ============================================

                    if (
                        !Number.isFinite(course.finalPrice) ||
                        course.finalPrice <= 0
                    ) {
                        throw new AppError(
                            "This course is free. Use free enrollment instead.",
                            HttpStatusCode.BAD_REQUEST,
                        );
                    }

                    const originalAmount =
                        Math.round(course.finalPrice * 100);

                    PaymentAmountPolicy.validatePayableAmount(
                        originalAmount,
                    );

                    // ============================================
                    // CHECK EXISTING ENROLLMENT
                    // ============================================

                    const existingEnrollment =
                        await EnrollmentModel.findOne({
                            userId,

                            courseId,
                        })
                            .session(session)
                            .exec();

                    if (
                        existingEnrollment?.status ===
                        EnrollmentStatus.ACTIVE
                    ) {
                        throw new AppError(
                            "You are already enrolled in this course",
                            HttpStatusCode.CONFLICT,
                        );
                    }

                    if (
                        existingEnrollment?.status ===
                        EnrollmentStatus.PENDING
                    ) {
                        throw new AppError(
                            "An enrollment for this course is already pending",
                            HttpStatusCode.CONFLICT,
                        );
                    }

                    // ============================================
                    // CHECK UNRESOLVED OR COMPLETED PAYMENTS
                    // ============================================

                    const conflictingPayment =
                        await PaymentModel.findOne({
                            userId,

                            courseId,

                            status: {
                                $in: [
                                    PaymentStatus.CREATED,
                                    PaymentStatus.PROCESSING,
                                    PaymentStatus.PAID,
                                ],
                            },
                        })
                            .session(session)
                            .exec();

                    if (conflictingPayment) {
                        throw new ExistingCoursePaymentError();
                    }

                    // ============================================
                    // REDEEM COUPON AND CALCULATE FINAL PRICE
                    // ============================================

                    const checkout =
                        await this._walletCouponRedemptionTransaction.execute(
                            {
                                userId,

                                courseId,

                                paymentId:
                                    paymentId.toString(),

                                originalAmount,

                                expectedAmount:
                                    input.expectedAmount,

                                couponCode,
                            },
                            session,
                        );

                    // ============================================
                    // DEDUCT UNIFIED WALLET BALANCE
                    // ============================================

                    const purchase =
                        await this._unifiedWalletPurchaseTransaction.execute(
                            {
                                userId,

                                type:
                                    StudentWalletTransactionType.COURSE_PURCHASE,

                                amount:
                                    checkout.finalAmount,

                                referenceId:
                                    paymentId.toString(),

                                description:
                                    "Course purchase using wallet",
                            },
                            session,
                        );

                    // ============================================
                    // VALIDATE PURCHASE LEDGER REFERENCES
                    // ============================================

                    const studentWalletTransactionId =
                        purchase.studentWalletTransaction?.transactionId;

                    const teacherWalletTransactionId =
                        purchase.teacherWalletTransaction?.transactionId;

                    if (
                        (
                            purchase.allocation.studentWalletDebit > 0 &&
                            !studentWalletTransactionId
                        ) ||
                        (
                            purchase.allocation.teacherWalletDebit > 0 &&
                            !teacherWalletTransactionId
                        )
                    ) {
                        throw new Error(
                            "Wallet purchase ledger references are incomplete",
                        );
                    }

                    if (
                        checkout.redemption &&
                        !checkout.redemption.redemptionId
                    ) {
                        throw new Error(
                            "Coupon redemption ID is missing",
                        );
                    }

                    const now = new Date();

                    // ============================================
                    // CREATE COMPLETED WALLET PAYMENT
                    // ============================================

                    const [createdPayment] =
                        await PaymentModel.create(
                            [
                                {
                                    _id: paymentId,

                                    userId,

                                    sourceType:
                                        RevenueSourceType.COURSE,

                                    sourceId:
                                        courseId,

                                    courseId,

                                    paymentMethod:
                                        PaymentMethod.WALLET,

                                    walletRequestId:
                                        requestId,

                                    studentWalletDebit:
                                        purchase.allocation.studentWalletDebit,

                                    teacherWalletDebit:
                                        purchase.allocation.teacherWalletDebit,

                                    studentWalletTransactionId,

                                    teacherWalletTransactionId,

                                    originalAmount:
                                        checkout.originalAmount,

                                    discountAmount:
                                        checkout.discountAmount,

                                    amount:
                                        checkout.finalAmount,

                                    currency: "INR",

                                    couponId:
                                        checkout.redemption?.couponId,

                                    couponCode:
                                        checkout.redemption?.couponCode,

                                    couponRedemptionId:
                                        checkout.redemption?.redemptionId,

                                    status:
                                        PaymentStatus.PAID,

                                    paidAt:
                                        now,
                                },
                            ],
                            {
                                session,
                            },
                        );

                    // ============================================
                    // ACTIVATE COURSE ENROLLMENT
                    // ============================================

                    let enrollmentDocument;

                    if (existingEnrollment) {
                        enrollmentDocument =
                            await EnrollmentModel.findOneAndUpdate(
                                {
                                    _id: existingEnrollment._id,

                                    status:
                                        EnrollmentStatus.CANCELLED,
                                },
                                {
                                    $set: {
                                        status:
                                            EnrollmentStatus.ACTIVE,

                                        enrolledAt:
                                            now,
                                    },
                                },
                                {
                                    returnDocument: "after",

                                    runValidators: true,

                                    session,
                                },
                            );

                        if (!enrollmentDocument) {
                            throw new AppError(
                                "Course enrollment state has changed",
                                HttpStatusCode.CONFLICT,
                            );
                        }
                    } else {
                        const [createdEnrollment] =
                            await EnrollmentModel.create(
                                [
                                    {
                                        userId,

                                        courseId,

                                        status:
                                            EnrollmentStatus.ACTIVE,

                                        enrolledAt:
                                            now,
                                    },
                                ],
                                {
                                    session,
                                },
                            );

                        enrollmentDocument =
                            createdEnrollment;
                    }

                    // ============================================
                    // UPDATE COURSE STUDENT COUNT
                    // ============================================

                    const updatedCourse =
                        await CourseModel.findOneAndUpdate(
                            {
                                _id: courseId,

                                status:
                                    CourseStatus.PUBLISHED,

                                teacherId:
                                    course.teacherId,

                                finalPrice:
                                    course.finalPrice,
                            },
                            {
                                $inc: {
                                    totalStudents: 1,
                                },
                            },
                            {
                                returnDocument: "after",

                                runValidators: true,

                                session,
                            },
                        );

                    if (!updatedCourse) {
                        throw new AppError(
                            "Course availability or pricing has changed",
                            HttpStatusCode.CONFLICT,
                        );
                    }

                    // ============================================
                    // CREDIT TEACHER EARNINGS
                    // ============================================

                    await this._teacherEarningTransaction.execute(
                        {
                            paymentId:
                                paymentId.toString(),

                            sourceType:
                                RevenueSourceType.COURSE,

                            sourceId:
                                courseId,

                            teacherId,

                            learnerId:
                                userId,

                            grossAmount:
                                checkout.finalAmount,

                            currency: "INR",

                            status:
                                EarningStatus.AVAILABLE,
                        },
                        session,
                    );

                    // ============================================
                    // REMOVE COURSE FROM WISHLIST
                    // ============================================

                    await WishlistModel.deleteOne(
                        {
                            userId,

                            courseId,
                        },
                        {
                            session,
                        },
                    );

                    // ============================================
                    // MAP COMPLETED PAYMENT
                    // ============================================

                    const payment =
                        PaymentPersistenceMapper.toDomain(
                            createdPayment,
                        );

                    if (
                        payment.sourceType !==
                        RevenueSourceType.COURSE ||
                        payment.paymentMethod !==
                        PaymentMethod.WALLET
                    ) {
                        throw new Error(
                            "Invalid completed wallet course payment",
                        );
                    }

                    // ============================================
                    // RETURN PURCHASE RESULT
                    // ============================================

                    return {
                        payment,

                        enrollment:
                            EnrollmentPersistenceMapper.toDomain(
                                enrollmentDocument,
                            ),

                        alreadyCompleted: false,
                    };
                },
            );
        } catch (error) {
            // ============================================
            // HANDLE CONCURRENT DUPLICATE PURCHASE
            // ============================================

            if (
                typeof error === "object" &&
                error !== null &&
                "code" in error &&
                error.code === 11000
            ) {
                throw new AppError(
                    "A conflicting purchase was detected. Please retry using the same request ID.",
                    HttpStatusCode.CONFLICT,
                );
            }

            throw error;
        } finally {
            await session.endSession();
        }
    }

    // ============================================
    // HANDLE ALREADY COMPLETED PURCHASE
    // ============================================

    private async getCompletedPurchase(
        document: PaymentDocument,

        userId: string,

        courseId: string,

        couponCode: string | undefined,

        expectedAmount: number,

        session: ClientSession,
    ): Promise<WalletCourseEnrollmentResult> {
        const payment =
            PaymentPersistenceMapper.toDomain(document);

        if (
            payment.sourceType !==
            RevenueSourceType.COURSE ||
            payment.paymentMethod !==
            PaymentMethod.WALLET ||
            payment.userId !== userId ||
            payment.courseId !== courseId ||
            payment.amount !== expectedAmount ||
            payment.couponCode !== couponCode
        ) {
            throw new AppError(
                "Wallet request ID has already been used for another purchase",
                HttpStatusCode.CONFLICT,
            );
        }

        if (payment.status !== PaymentStatus.PAID) {
            throw new AppError(
                "Wallet payment is no longer active",
                HttpStatusCode.CONFLICT,
            );
        }

        // ============================================
        // VALIDATE EXISTING STUDENT WALLET TRANSACTION
        // ============================================

        if (payment.studentWalletDebit > 0) {
            const transaction =
                await StudentWalletTransactionModel.findById(
                    payment.studentWalletTransactionId,
                )
                    .session(session)
                    .exec();

            if (
                !transaction ||
                transaction.userId.toString() !== userId ||
                transaction.referenceId !==
                document._id.toString() ||
                transaction.type !==
                StudentWalletTransactionType.COURSE_PURCHASE ||
                transaction.amount !==
                payment.studentWalletDebit ||
                transaction.balanceChange !==
                -payment.studentWalletDebit ||
                transaction.currency !== "INR"
            ) {
                throw new Error(
                    "Completed course purchase has an inconsistent student wallet transaction",
                );
            }
        }

        // ============================================
        // VALIDATE EXISTING TEACHER WALLET TRANSACTION
        // ============================================

        if (payment.teacherWalletDebit > 0) {
            const transaction =
                await WalletTransactionModel.findById(
                    payment.teacherWalletTransactionId,
                )
                    .session(session)
                    .exec();

            if (
                !transaction ||
                transaction.userId.toString() !== userId ||
                transaction.referenceId.toString() !==
                document._id.toString() ||
                transaction.type !==
                WalletTransactionType.COURSE_PURCHASE ||
                transaction.amount !==
                payment.teacherWalletDebit ||
                transaction.availableBalanceChange !==
                -payment.teacherWalletDebit ||
                transaction.pendingBalanceChange !== 0 ||
                transaction.reservedBalanceChange !== 0 ||
                transaction.currency !== "INR"
            ) {
                throw new Error(
                    "Completed course purchase has an inconsistent teacher wallet transaction",
                );
            }
        }

        // ============================================
        // VALIDATE EXISTING COUPON REDEMPTION
        // ============================================

        const hasCoupon =
            payment.couponId !== undefined ||
            payment.couponCode !== undefined ||
            payment.couponRedemptionId !== undefined ||
            (payment.discountAmount ?? 0) > 0;

        if (hasCoupon) {
            if (
                !payment.couponId ||
                !payment.couponCode ||
                !payment.couponRedemptionId
            ) {
                throw new Error(
                    "Completed wallet payment has incomplete coupon references",
                );
            }

            const redemption =
                await CouponRedemptionModel.findById(
                    payment.couponRedemptionId,
                )
                    .session(session)
                    .exec();

            if (
                !redemption ||
                redemption.status !==
                CouponRedemptionStatus.REDEEMED ||
                redemption.paymentId?.toString() !==
                document._id.toString() ||
                redemption.userId.toString() !== userId ||
                redemption.courseId.toString() !== courseId ||
                redemption.couponId.toString() !==
                payment.couponId ||
                redemption.couponCode !==
                payment.couponCode ||
                redemption.originalAmount !==
                payment.originalAmount ||
                redemption.discountAmount !==
                payment.discountAmount ||
                redemption.finalAmount !==
                payment.amount
            ) {
                throw new Error(
                    "Completed wallet payment has an inconsistent coupon redemption",
                );
            }
        }

        // ============================================
        // VALIDATE EXISTING ENROLLMENT
        // ============================================

        const enrollment =
            await EnrollmentModel.findOne({
                userId,

                courseId,

                status:
                    EnrollmentStatus.ACTIVE,
            })
                .session(session)
                .exec();

        if (!enrollment) {
            throw new Error(
                "Completed wallet payment has no active enrollment",
            );
        }

        // ============================================
        // RETURN PREVIOUSLY COMPLETED PURCHASE
        // ============================================

        return {
            payment,

            enrollment:
                EnrollmentPersistenceMapper.toDomain(
                    enrollment,
                ),

            alreadyCompleted: true,
        };
    }

    // ============================================
    // VALIDATE TRANSACTION INPUT
    // ============================================

    private validateInput(
        input: WalletCourseEnrollmentInput,
    ): void {
        const objectIdPattern =
            /^[a-f\d]{24}$/i;

        const requestIdPattern =
            /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

        if (
            typeof input.userId !== "string" ||
            !objectIdPattern.test(input.userId) ||
            typeof input.courseId !== "string" ||
            !objectIdPattern.test(input.courseId)
        ) {
            throw new AppError(
                "Invalid user or course ID",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        if (
            typeof input.requestId !== "string" ||
            !requestIdPattern.test(input.requestId)
        ) {
            throw new AppError(
                "Invalid wallet purchase request ID",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        PaymentAmountPolicy.validatePayableAmount(
            input.expectedAmount,
        );

        if (input.couponCode !== undefined) {
            if (typeof input.couponCode !== "string") {
                throw new AppError(
                    "Invalid coupon code",
                    HttpStatusCode.BAD_REQUEST,
                );
            }

            CouponPolicy.validateCode(
                input.couponCode,
            );
        }
    }
}