import { Document, Schema, model, Types } from "mongoose";

import { WrittenAssignmentSubmissionStatus } from "../../../domain/entities/WrittenAssignmentSubmission";

export interface WrittenAssignmentSubmissionDocument extends Document {
    _id: Types.ObjectId;

    writtenAssignmentId: Types.ObjectId;
    userId: Types.ObjectId;

    fileKey: string;

    status: WrittenAssignmentSubmissionStatus;

    marksAwarded?: number;
    teacherFeedback?: string;

    submittedAt: Date;
    reviewedAt?: Date;

    gradedBy?: Types.ObjectId;

    createdAt: Date;
    updatedAt: Date;
}

const writtenAssignmentSubmissionSchema =
    new Schema<WrittenAssignmentSubmissionDocument>(
        {
            writtenAssignmentId: {
                type: Schema.Types.ObjectId,
                ref: "WrittenAssignment",
                required: true,
                index: true,
            },

            userId: {
                type: Schema.Types.ObjectId,
                ref: "User",
                required: true,
                index: true,
            },

            fileKey: {
                type: String,
                required: true,
                trim: true,
            },

            status: {
                type: String,
                enum: Object.values(WrittenAssignmentSubmissionStatus),
                required: true,
                default: WrittenAssignmentSubmissionStatus.SUBMITTED,
            },

            marksAwarded: {
                type: Number,
                min: 0,
            },

            teacherFeedback: {
                type: String,
                trim: true,
                maxlength: 2000,
            },

            submittedAt: {
                type: Date,
                required: true,
            },

            reviewedAt: {
                type: Date,
            },

            gradedBy: {
                type: Schema.Types.ObjectId,
                ref: "User",
            },
        },
        {
            timestamps: true,
        },
    );

// One current submission per student per written assignment.
writtenAssignmentSubmissionSchema.index(
    {
        writtenAssignmentId: 1,
        userId: 1,
    },
    {
        unique: true,
        name: "unique_written_assignment_student_submission",
    },
);

export const WrittenAssignmentSubmissionModel =
    model<WrittenAssignmentSubmissionDocument>(
        "WrittenAssignmentSubmission",
        writtenAssignmentSubmissionSchema,
    );