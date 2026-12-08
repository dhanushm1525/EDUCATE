import { Schema, model, Document, Types } from "mongoose";

export interface ReviewDocument extends Document {
    _id: Types.ObjectId;

    courseId: Types.ObjectId;
    userId: Types.ObjectId;

    rating: number;
    comment?: string;

    createdAt: Date;
    updatedAt: Date;
}

const reviewSchema = new Schema<ReviewDocument>(
    {
        courseId: {
            type: Schema.Types.ObjectId,
            ref: "Course",
            required: true,
        },

        userId: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },

        rating: {
            type: Number,
            required: true,
            min: 1,
            max: 5,
            validate: {
                validator: (value: number) => Number.isInteger(value),
                message: "Rating must be an integer",
            },
        },

        comment: {
            type: String,
            trim: true,
            maxlength: 1000,
        },
    },
    {
        timestamps: true,
    },
);

reviewSchema.index(
    { courseId: 1, userId: 1 },
    { unique: true },
);

reviewSchema.index({
    courseId: 1,
    createdAt: -1,
    _id: -1,
});

reviewSchema.index({
    createdAt: -1,
    _id: -1,
});

export const ReviewModel = model<ReviewDocument>(
    "Review",
    reviewSchema,
);