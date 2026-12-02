import { Document, Schema, model, Types } from "mongoose";

export interface WrittenAssignmentDocument extends Document {
    _id: Types.ObjectId;
    lessonId: Types.ObjectId;

    title: string;
    description?: string;

    maxMarks: number;
    dueDate?: Date | null;
    isRequired: boolean;

    createdAt: Date;
    updatedAt: Date;
}

const writtenAssignmentSchema = new Schema<WrittenAssignmentDocument>(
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

        dueDate: {
            type: Date,
            default: null,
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

export const WrittenAssignmentModel = model<WrittenAssignmentDocument>(
    "WrittenAssignment",
    writtenAssignmentSchema,
);