import { Types } from "mongoose";

import { Review } from "../../domain/entities/Review";

import {
    IReviewRepository,
    ReviewPagination,
} from "../../domain/repositories/courseRepositories/IReviewRepository";

import { BaseRepository } from "./BaseRepository";

import {
    ReviewDocument,
    ReviewModel,
} from "../database/models/ReviewModel";

import { ReviewPersistenceMapper } from "../mappers/ReviewPersistenceMapper";

export class MongoReviewRepository
    extends BaseRepository<ReviewDocument>
    implements IReviewRepository {

    constructor() {
        super(ReviewModel);
    }

    async findById(
        reviewId: string,
    ): Promise<Review | null> {
        const document =
            await this.findByIdDocument(reviewId);

        return document
            ? ReviewPersistenceMapper.toDomain(document)
            : null;
    }

    async findByUserAndCourse(
        userId: string,
        courseId: string,
    ): Promise<Review | null> {
        const document = await this.findOneDocument({
            userId: new Types.ObjectId(userId),
            courseId: new Types.ObjectId(courseId),
        });

        return document
            ? ReviewPersistenceMapper.toDomain(document)
            : null;
    }

    async findByCourseId(
        courseId: string,
        page: number,
        limit: number,
    ): Promise<ReviewPagination> {
        const filter = {
            courseId: new Types.ObjectId(courseId),
        };

        const skip = (page - 1) * limit;

        const [documents, total] = await Promise.all([
            this.model
                .find(filter)
                .sort({ createdAt: -1, _id: -1 })
                .skip(skip)
                .limit(limit)
                .exec(),

            this.countDocuments(filter),
        ]);

        return {
            reviews: documents.map(
                ReviewPersistenceMapper.toDomain,
            ),
            total,
        };
    }

    async findAll(
        page: number,
        limit: number,
    ): Promise<ReviewPagination> {
        const skip = (page - 1) * limit;

        const [documents, total] = await Promise.all([
            this.model
                .find()
                .sort({ createdAt: -1, _id: -1 })
                .skip(skip)
                .limit(limit)
                .exec(),

            this.countDocuments(),
        ]);

        return {
            reviews: documents.map(
                ReviewPersistenceMapper.toDomain,
            ),
            total,
        };
    }
}