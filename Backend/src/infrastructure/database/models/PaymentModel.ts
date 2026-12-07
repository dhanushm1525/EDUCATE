
import { Document, Schema, model, Types } from "mongoose";
import { PaymentStatus } from "../../../domain/entities/Payment";

export interface PaymentDocument extends Document {
  userId: Types.ObjectId;
  courseId: Types.ObjectId;
  razorpayOrderId: string;
  razorpayPaymentId?: string;
  amount: number;
  currency: string;
  status: PaymentStatus;
  failureReason?: string;
  paidAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const paymentSchema = new Schema<PaymentDocument>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    courseId: {
      type: Schema.Types.ObjectId,
      ref: "Course",
      required: true,
    },

    razorpayOrderId: {
      type: String,
      required: true,
      unique: true,
    },

    razorpayPaymentId: {
      type: String,
      unique: true,
      sparse: true,
    },

    amount: {
      type: Number,
      required: true,
      min: 1,
    },

    currency: {
      type: String,
      required: true,
      default: "INR",
    },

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
  },
  {
    timestamps: true,
  },
);

// Supports retrieving a user's payment history.
paymentSchema.index({ userId: 1, createdAt: -1 });

// Supports course-level payment queries.
paymentSchema.index({ courseId: 1, status: 1 });

export const PaymentModel = model<PaymentDocument>(
  "Payment",
  paymentSchema,
);
