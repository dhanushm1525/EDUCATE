import { Schema, model, Document, Types } from "mongoose";

export interface WishlistDocument extends Document {
    _id: Types.ObjectId;

    userId: Types.ObjectId;
    courseId: Types.ObjectId;

    createdAt: Date;
    updatedAt: Date;
}

const wishlistSchema = new Schema<WishlistDocument>(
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
    },
    {
        timestamps: true,
    },
);

wishlistSchema.index(
    { userId: 1, courseId: 1 },
    { unique: true },
);

wishlistSchema.index({
    userId: 1,
    createdAt: -1,
    _id: -1,
});

export const WishlistModel = model<WishlistDocument>(
    "Wishlist",
    wishlistSchema,
);