import mongoose, { ClientSession, Types } from "mongoose";

import { Review } from "../../domain/entities/Review";

import { IReviewTransaction } from "../../application/interfaces/services/IReviewTransaction";

import { ReviewStatistics } from "../../domain/repositories/courseRepositories/IReviewRepository";

import { ReviewModel } from "../database/models/ReviewModel";
import { CourseModel } from "../database/models/CourseModel";

import { ReviewPersistenceMapper } from "../mappers/ReviewPersistenceMapper";

import { AppError } from "../../shared/errors/AppError";
import { HttpStatusCode } from "../../shared/enums/HttpStatusCode";

export class MongoReviewTransaction implements IReviewTransaction {

    async createReview(review: Review): Promise<Review> {
        try {
            return await this.executeTransaction(async (session) => {
                const documentData =
                    ReviewPersistenceMapper.toPersistence(review);

                const [document] = await ReviewModel.create(
                    [documentData],
                    { session },
                );

                await this.updateCourseStatistics(
                    review.courseId,
                    session,
                );

                return ReviewPersistenceMapper.toDomain(document);
            });
        } catch (error) {
            if (this.isDuplicateKeyError(error)) {
                throw new AppError(
                    "You have already reviewed this course",
                    HttpStatusCode.CONFLICT,
                );
            }

            throw error;
        }
    }

    async updateReview(
        reviewId: string,
        changes: Partial<Pick<Review, "rating" | "comment">>,
    ): Promise<Review | null> {
        return this.executeTransaction(async (session) => {
            const updateData =
                ReviewPersistenceMapper.toPersistenceUpdate(changes);

            const document = await ReviewModel.findByIdAndUpdate(
                reviewId,
                { $set: updateData },
                {
                    new: true,
                    runValidators: true,
                    session,
                },
            ).exec();

            if (!document) {
                return null;
            }

            await this.updateCourseStatistics(
                document.courseId.toString(),
                session,
            );

            return ReviewPersistenceMapper.toDomain(document);
        });
    }

    async deleteReview(reviewId: string): Promise<boolean> {
        try {
            return await this.executeTransaction(
                async (session) => {


                    const document = await ReviewModel.findOneAndDelete(
                        { _id: reviewId },
                        { session },
                    ).exec();

                    if (!document) {


                        return false;
                    }





                    await this.updateCourseStatistics(
                        document.courseId.toString(),
                        session,
                    );



                    return true;
                },
            );
        } catch (error: unknown) {
            console.error("[ReviewDelete] Transaction failed:", error);

            throw error;
        }
    }

    private async updateCourseStatistics(
        courseId: string,
        session: ClientSession,
    ): Promise<void> {
        const [statistics] =
            await ReviewModel.aggregate<ReviewStatistics>([
                {
                    $match: {
                        courseId: new Types.ObjectId(courseId),
                    },
                },
                {
                    $group: {
                        _id: null,
                        averageRating: {
                            $avg: "$rating",
                        },
                        totalReviews: {
                            $sum: 1,
                        },
                    },
                },
                {
                    $project: {
                        _id: 0,
                        averageRating: 1,
                        totalReviews: 1,
                    },
                },
            ])
                .session(session)
                .exec();

        const updatedCourse = await CourseModel.findByIdAndUpdate(
            courseId,
            {
                $set: {
                    averageRating: statistics?.averageRating ?? 0,
                    totalReviews: statistics?.totalReviews ?? 0,
                },
            },
            {
                new: true,
                runValidators: true,
                session,
            },
        ).exec();

        if (!updatedCourse) {
            throw new AppError(
                "Course not found",
                HttpStatusCode.NOT_FOUND,
            );
        }
    }

    private async executeTransaction<T>(
        operation: (session: ClientSession) => Promise<T>,
    ): Promise<T> {
        const session = await mongoose.startSession();

        try {
            return await session.withTransaction(
                async () => operation(session),
            );
        } finally {
            await session.endSession();
        }
    }

    private isDuplicateKeyError(error: unknown): boolean {
        return (
            typeof error === "object" &&
            error !== null &&
            "code" in error &&
            error.code === 11000
        );
    }
}