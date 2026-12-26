import {
  Document,
  Schema,
  model,
  Types,
} from "mongoose";

// ============================================
// COURSE CHECKOUT GUARD DOCUMENT
// ============================================

export interface CourseCheckoutGuardDocument
  extends Document {
  userId: Types.ObjectId;

  courseId: Types.ObjectId;

  version: number;

  createdAt: Date;

  updatedAt: Date;
}

// ============================================
// COURSE CHECKOUT GUARD SCHEMA
// ============================================

const courseCheckoutGuardSchema =
  new Schema<CourseCheckoutGuardDocument>(
    {
      userId: {
        type: Schema.Types.ObjectId,

        ref: "User",

        required: true,

        immutable: true,
      },

      courseId: {
        type: Schema.Types.ObjectId,

        ref: "Course",

        required: true,

        immutable: true,
      },

      version: {
        type: Number,

        required: true,

        default: 0,

        min: 0,

        validate: Number.isSafeInteger,
      },
    },
    {
      timestamps: true,
    },
  );

// ============================================
// ONE CHECKOUT GUARD PER LEARNER AND COURSE
// ============================================

courseCheckoutGuardSchema.index(
  {
    userId: 1,

    courseId: 1,
  },
  {
    unique: true,
  },
);

// ============================================
// EXPORT MODEL
// ============================================

export const CourseCheckoutGuardModel =
  model<CourseCheckoutGuardDocument>(
    "CourseCheckoutGuard",

    courseCheckoutGuardSchema,
  );