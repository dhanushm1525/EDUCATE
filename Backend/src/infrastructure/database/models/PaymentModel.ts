import { Document, Schema, model, Types } from "mongoose";

import { PaymentStatus } from "../../../domain/entities/Payment";

import { SubscriptionBillingPeriod } from "../../../domain/entities/SubscriptionPlan";

import { RevenueSourceType } from "../../../shared/enums/RevenueSourceType";

import { PaymentMethod } from "../../../shared/enums/PaymentMethod";

// ============================================
// PAYMENT DOCUMENT
// ============================================

export interface PaymentDocument extends Document {
  userId: Types.ObjectId;

  sourceType?: RevenueSourceType;

  sourceId?: Types.ObjectId;

  courseId?: Types.ObjectId;

  liveSessionId?: Types.ObjectId;

  bookingId?: Types.ObjectId;

  reservationAttemptId?: string;

  subscriptionBillingPeriod?: SubscriptionBillingPeriod;

  paymentMethod?: PaymentMethod;

  // ============================================
  // RAZORPAY PAYMENT REFERENCES
  // ============================================

  razorpayOrderId?: string;

  razorpayPaymentId?: string;

  // ============================================
  // WALLET PAYMENT REFERENCES
  // ============================================

  walletRequestId?: string;

  studentWalletDebit?: number;

  teacherWalletDebit?: number;

  studentWalletTransactionId?: Types.ObjectId;

  teacherWalletTransactionId?: Types.ObjectId;

  // ============================================
  // PRICING
  // ============================================

  originalAmount?: number;

  discountAmount?: number;

  amount: number;

  currency: string;

  // ============================================
  // COUPON REFERENCES
  // ============================================

  couponId?: Types.ObjectId;

  couponCode?: string;

  couponRedemptionId?: Types.ObjectId;

  // ============================================
  // PAYMENT STATUS
  // ============================================

  status: PaymentStatus;

  failureReason?: string;

  paidAt?: Date;

  // ============================================
  // ABANDONED PAYMENT RECONCILIATION
  // ============================================

  abandonedAt?: Date;

  nextAbandonedReconciliationAt?: Date;

  createdAt: Date;

  updatedAt: Date;
}

// ============================================
// PAYMENT SCHEMA
// ============================================

const paymentSchema = new Schema<PaymentDocument>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },

    // ============================================
    // PAYMENT SOURCE
    // ============================================

    sourceType: {
      type: String,
      enum: Object.values(RevenueSourceType),
      required: true,
      immutable: true,
    },

    sourceId: {
      type: Schema.Types.ObjectId,
      required: true,
      immutable: true,
    },

    courseId: {
      type: Schema.Types.ObjectId,
      ref: "Course",
      immutable: true,
    },

    liveSessionId: {
      type: Schema.Types.ObjectId,
      ref: "LiveSession",
      immutable: true,
    },

    bookingId: {
      type: Schema.Types.ObjectId,
      ref: "LiveSessionBooking",
      immutable: true,
    },

    reservationAttemptId: {
      type: String,
      trim: true,
      immutable: true,
      match:
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    },

    // ============================================
    // SUBSCRIPTION PURCHASE SNAPSHOT
    // ============================================

    subscriptionBillingPeriod: {
      type: String,
      enum: Object.values(SubscriptionBillingPeriod),
      immutable: true,
    },

    // ============================================
    // PAYMENT METHOD
    // ============================================

    paymentMethod: {
      type: String,
      enum: Object.values(PaymentMethod),
      required: true,
      default: PaymentMethod.RAZORPAY,
      immutable: true,
    },

    // ============================================
    // RAZORPAY PAYMENT REFERENCES
    // ============================================

    razorpayOrderId: {
      type: String,
      immutable: true,
    },

    razorpayPaymentId: {
      type: String,
      unique: true,
      sparse: true,
    },

    // ============================================
    // WALLET PAYMENT REFERENCES
    // ============================================

    walletRequestId: {
      type: String,
      trim: true,
      lowercase: true,
      immutable: true,
      match:
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    },

    studentWalletDebit: {
      type: Number,
      min: 0,
      immutable: true,
      validate: Number.isSafeInteger,
    },

    teacherWalletDebit: {
      type: Number,
      min: 0,
      immutable: true,
      validate: Number.isSafeInteger,
    },

    studentWalletTransactionId: {
      type: Schema.Types.ObjectId,
      ref: "StudentWalletTransaction",
      immutable: true,
    },

    teacherWalletTransactionId: {
      type: Schema.Types.ObjectId,
      ref: "WalletTransaction",
      immutable: true,
    },

    // ============================================
    // PRICING
    // ============================================

    originalAmount: {
      type: Number,
      min: 1,
      immutable: true,
      validate: {
        validator: Number.isSafeInteger,
        message: "Original amount must be an integer",
      },
    },

    discountAmount: {
      type: Number,
      min: 0,
      immutable: true,
      validate: {
        validator: Number.isSafeInteger,
        message: "Discount amount must be an integer",
      },
    },

    amount: {
      type: Number,
      required: true,
      min: 1,
      immutable: true,
      validate: {
        validator: Number.isSafeInteger,
        message: "Payment amount must be an integer",
      },
    },

    currency: {
      type: String,
      required: true,
      default: "INR",
      immutable: true,
    },

    // ============================================
    // COUPON REFERENCES
    // ============================================

    couponId: {
      type: Schema.Types.ObjectId,
      ref: "Coupon",
      immutable: true,
    },

    couponCode: {
      type: String,
      trim: true,
      uppercase: true,
      immutable: true,
    },

    couponRedemptionId: {
      type: Schema.Types.ObjectId,
      ref: "CouponRedemption",
      immutable: true,
    },

    // ============================================
    // PAYMENT STATUS
    // ============================================

    status: {
      type: String,
      enum: Object.values(PaymentStatus),
      required: true,
      default: PaymentStatus.CREATED,
    },

    failureReason: {
      type: String,
    },

    paidAt: {
      type: Date,
    },

    // ============================================
    // ABANDONED PAYMENT RECONCILIATION
    // ============================================

    abandonedAt: {
      type: Date,
    },

    nextAbandonedReconciliationAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  },
);

// ============================================
// VALIDATE PAYMENT METHOD
// ============================================

paymentSchema.pre("validate", function () {
  const paymentMethod =
    this.paymentMethod === undefined
      ? PaymentMethod.RAZORPAY
      : this.paymentMethod;

  // ============================================
  // VALIDATE RAZORPAY PAYMENT
  // ============================================

  if (paymentMethod === PaymentMethod.RAZORPAY) {
    if (
      typeof this.razorpayOrderId !== "string" ||
      !this.razorpayOrderId.trim()
    ) {
      this.invalidate(
        "razorpayOrderId",
        "Razorpay payments require an order ID",
      );
    }

    if (
      this.walletRequestId !== undefined ||
      this.studentWalletDebit !== undefined ||
      this.teacherWalletDebit !== undefined ||
      this.studentWalletTransactionId !== undefined ||
      this.teacherWalletTransactionId !== undefined
    ) {
      this.invalidate(
        "paymentMethod",
        "Razorpay payments cannot contain wallet debit references",
      );
    }

    return;
  }

  // ============================================
  // VALIDATE SUPPORTED PAYMENT METHOD
  // ============================================

  if (paymentMethod !== PaymentMethod.WALLET) {
    this.invalidate(
      "paymentMethod",
      "Unsupported payment method",
    );

    return;
  }

  // ============================================
  // VALIDATE WALLET REQUEST ID
  // ============================================

  if (!this.walletRequestId) {
    this.invalidate(
      "walletRequestId",
      "Wallet payments require a request ID",
    );
  }

  // ============================================
  // PROHIBIT RAZORPAY REFERENCES
  // ============================================

  if (
    this.razorpayOrderId !== undefined ||
    this.razorpayPaymentId !== undefined
  ) {
    this.invalidate(
      "paymentMethod",
      "Wallet payments cannot contain Razorpay references",
    );
  }

  // ============================================
  // VALIDATE WALLET PAYMENT STATUS
  // ============================================

  if (
    this.status !== PaymentStatus.PAID &&
    this.status !== PaymentStatus.REFUNDED
  ) {
    this.invalidate(
      "status",
      "Wallet payment must be paid or refunded",
    );
  }

  if (
    !(this.paidAt instanceof Date) ||
    !Number.isFinite(this.paidAt.getTime())
  ) {
    this.invalidate(
      "paidAt",
      "Wallet payments require a valid paid timestamp",
    );
  }

  if (this.currency !== "INR") {
    this.invalidate(
      "currency",
      "Wallet payments must use INR",
    );
  }

  // ============================================
  // VALIDATE WALLET PAYMENT ALLOCATION
  // ============================================

  const studentDebit = this.studentWalletDebit;

  const teacherDebit = this.teacherWalletDebit;

  if (
    typeof studentDebit !== "number" ||
    typeof teacherDebit !== "number" ||
    !Number.isSafeInteger(studentDebit) ||
    !Number.isSafeInteger(teacherDebit) ||
    studentDebit < 0 ||
    teacherDebit < 0
  ) {
    this.invalidate(
      "studentWalletDebit",
      "Wallet deductions must be non-negative integer amounts",
    );

    return;
  }

  const totalDebit = studentDebit + teacherDebit;

  if (
    !Number.isSafeInteger(totalDebit) ||
    totalDebit !== this.amount
  ) {
    this.invalidate(
      "amount",
      "Wallet deductions must equal the full payment amount",
    );
  }

  // ============================================
  // VALIDATE STUDENT WALLET LEDGER REFERENCE
  // ============================================

  if (
    (studentDebit > 0 &&
      !this.studentWalletTransactionId) ||
    (studentDebit === 0 &&
      this.studentWalletTransactionId !== undefined)
  ) {
    this.invalidate(
      "studentWalletTransactionId",
      "Student wallet deduction and transaction reference must match",
    );
  }

  // ============================================
  // VALIDATE TEACHER WALLET LEDGER REFERENCE
  // ============================================

  if (
    (teacherDebit > 0 &&
      !this.teacherWalletTransactionId) ||
    (teacherDebit === 0 &&
      this.teacherWalletTransactionId !== undefined)
  ) {
    this.invalidate(
      "teacherWalletTransactionId",
      "Teacher wallet deduction and transaction reference must match",
    );
  }
});

// ============================================
// VALIDATE PAYMENT SOURCE
// ============================================

paymentSchema.pre("validate", function () {
  // ============================================
  // PROHIBIT UNRELATED SUBSCRIPTION DETAILS
  // ============================================

  if (
    this.sourceType !== RevenueSourceType.SUBSCRIPTION &&
    this.subscriptionBillingPeriod !== undefined
  ) {
    this.invalidate(
      "subscriptionBillingPeriod",
      "Only subscription payments can contain a billing period",
    );
  }

  // ============================================
  // COURSE PAYMENT
  // ============================================

  if (this.sourceType === RevenueSourceType.COURSE) {
    if (!this.courseId) {
      this.invalidate(
        "courseId",
        "Course payments require a course ID",
      );
    }

    if (
      this.sourceId?.toString() !==
      this.courseId?.toString()
    ) {
      this.invalidate(
        "sourceId",
        "Payment source must match course ID",
      );
    }

    if (
      this.liveSessionId !== undefined ||
      this.bookingId !== undefined ||
      this.reservationAttemptId !== undefined
    ) {
      this.invalidate(
        "sourceType",
        "Course payments cannot contain live session references",
      );
    }

    return;
  }

  // ============================================
  // LIVE SESSION PAYMENT
  // ============================================

  if (this.sourceType === RevenueSourceType.LIVE_CLASS) {
    if (!this.liveSessionId) {
      this.invalidate(
        "liveSessionId",
        "Live session payments require a session ID",
      );
    }

    if (!this.bookingId) {
      this.invalidate(
        "bookingId",
        "Live session payments require a booking ID",
      );
    }

    if (!this.reservationAttemptId) {
      this.invalidate(
        "reservationAttemptId",
        "Live session payments require a reservation attempt ID",
      );
    }

    if (
      this.sourceId?.toString() !==
      this.liveSessionId?.toString()
    ) {
      this.invalidate(
        "sourceId",
        "Payment source must match live session ID",
      );
    }

    if (this.courseId !== undefined) {
      this.invalidate(
        "sourceType",
        "Live session payments cannot contain a course ID",
      );
    }

    if (
      this.couponId !== undefined ||
      this.couponCode !== undefined ||
      this.couponRedemptionId !== undefined ||
      (this.discountAmount ?? 0) !== 0
    ) {
      this.invalidate(
        "couponId",
        "Coupons are not supported for live session payments",
      );
    }

    if (
      this.originalAmount !== undefined &&
      this.originalAmount !== this.amount
    ) {
      this.invalidate(
        "originalAmount",
        "Live session payments cannot contain discounted pricing",
      );
    }

    return;
  }

  // ============================================
  // SUBSCRIPTION PAYMENT
  // ============================================

  if (this.sourceType === RevenueSourceType.SUBSCRIPTION) {
    // sourceId references the subscription plan.

    if (!this.sourceId) {
      this.invalidate(
        "sourceId",
        "Subscription payments require a plan ID",
      );
    }

    if (
      this.subscriptionBillingPeriod !==
        SubscriptionBillingPeriod.MONTHLY &&
      this.subscriptionBillingPeriod !==
        SubscriptionBillingPeriod.YEARLY
    ) {
      this.invalidate(
        "subscriptionBillingPeriod",
        "Subscription payments require a valid billing period",
      );
    }

    // ============================================
    // PROHIBIT COURSE AND LIVE SESSION REFERENCES
    // ============================================

    if (
      this.courseId !== undefined ||
      this.liveSessionId !== undefined ||
      this.bookingId !== undefined ||
      this.reservationAttemptId !== undefined
    ) {
      this.invalidate(
        "sourceType",
        "Subscription payments cannot contain course or live session references",
      );
    }

    // ============================================
    // PROHIBIT COUPONS
    // ============================================

    if (
      this.couponId !== undefined ||
      this.couponCode !== undefined ||
      this.couponRedemptionId !== undefined ||
      (this.discountAmount ?? 0) !== 0
    ) {
      this.invalidate(
        "couponId",
        "Coupons are not supported for subscription payments",
      );
    }

    // ============================================
    // VALIDATE SUBSCRIPTION PRICING
    // ============================================

    if (
      this.originalAmount !== undefined &&
      this.originalAmount !== this.amount
    ) {
      this.invalidate(
        "originalAmount",
        "Subscription payments cannot contain discounted pricing",
      );
    }

    if (this.currency !== "INR") {
      this.invalidate(
        "currency",
        "Subscription payments must use INR",
      );
    }

    return;
  }

  this.invalidate(
    "sourceType",
    "Unsupported payment source type",
  );
});

// ============================================
// PAYMENT INDEXES
// ============================================

// Unique Razorpay order IDs.
// Wallet payments are excluded from this index.

paymentSchema.index(
  {
    razorpayOrderId: 1,
  },
  {
    name: "payment_razorpay_order_unique",

    unique: true,

    partialFilterExpression: {
      razorpayOrderId: {
        $type: "string",
      },
    },
  },
);

// Prevent duplicate wallet payment requests.

paymentSchema.index(
  {
    userId: 1,
    walletRequestId: 1,
  },
  {
    unique: true,

    partialFilterExpression: {
      walletRequestId: {
        $type: "string",
      },
    },
  },
);

// Prevent reusing a student wallet ledger entry.

paymentSchema.index(
  {
    studentWalletTransactionId: 1,
  },
  {
    unique: true,

    partialFilterExpression: {
      studentWalletTransactionId: {
        $type: "objectId",
      },
    },
  },
);

// Prevent reusing a teacher wallet ledger entry.

paymentSchema.index(
  {
    teacherWalletTransactionId: 1,
  },
  {
    unique: true,

    partialFilterExpression: {
      teacherWalletTransactionId: {
        $type: "objectId",
      },
    },
  },
);

// User payment history.

paymentSchema.index({
  userId: 1,
  createdAt: -1,
});

// Existing course-level queries.

paymentSchema.index({
  courseId: 1,
  status: 1,
});

// Generalized payment source queries.

paymentSchema.index({
  sourceType: 1,
  sourceId: 1,
  status: 1,
});

// Coupon-related queries.

paymentSchema.index({
  couponId: 1,
  status: 1,
});

// Prevent multiple payments for one coupon redemption.

paymentSchema.index(
  {
    couponRedemptionId: 1,
  },
  {
    unique: true,

    partialFilterExpression: {
      couponRedemptionId: {
        $type: "objectId",
      },
    },
  },
);

// One payment per live session reservation attempt.

paymentSchema.index(
  {
    reservationAttemptId: 1,
  },
  {
    unique: true,

    partialFilterExpression: {
      reservationAttemptId: {
        $type: "string",
      },
    },
  },
);

// Booking payment history.

paymentSchema.index({
  bookingId: 1,
  createdAt: -1,
});

// ============================================
// EXPORT PAYMENT MODEL
// ============================================

export const PaymentModel = model<PaymentDocument>(
  "Payment",

  paymentSchema,
);