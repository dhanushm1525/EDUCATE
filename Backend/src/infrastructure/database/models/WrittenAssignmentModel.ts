import {
  Document,
  Schema,
  model,
  Types,
} from "mongoose";

// ============================================
// WRITTEN ASSIGNMENT DOCUMENT
// ============================================

export interface WrittenAssignmentDocument
  extends Document {
  _id: Types.ObjectId;

  lessonId: Types.ObjectId;

  title: string;

  description?: string;

  maxMarks: number;

  isRequired: boolean;

  createdAt: Date;

  updatedAt: Date;
}

// ============================================
// WRITTEN ASSIGNMENT SCHEMA
// ============================================

const writtenAssignmentSchema =
  new Schema<WrittenAssignmentDocument>(
    {
      lessonId: {
        type: Schema.Types.ObjectId,

        ref: "Lesson",

        required: true,

        index: true,
      },

      title: {
        type: String,

        required: true,

        trim: true,
      },

      description: {
        type: String,

        trim: true,
      },

      maxMarks: {
        type: Number,

        required: true,

        min: 1,
      },

      isRequired: {
        type: Boolean,

        required: true,

        default: true,
      },
    },
    {
      timestamps: true,
    },
  );

// ============================================
// EXPORT WRITTEN ASSIGNMENT MODEL
// ============================================

export const WrittenAssignmentModel =
  model<WrittenAssignmentDocument>(
    "WrittenAssignment",

    writtenAssignmentSchema,
  );