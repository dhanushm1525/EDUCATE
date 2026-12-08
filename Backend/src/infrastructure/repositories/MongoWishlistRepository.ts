import { Types } from "mongoose";

import { Wishlist } from "../../domain/entities/Wishlist";

import { IWishlistRepository } from "../../domain/repositories/courseRepositories/IWishlistRepository";

import { BaseRepository } from "./BaseRepository";

import {
    WishlistDocument,
    WishlistModel,
} from "../database/models/WishlistModel";

import { WishlistPersistenceMapper } from "../mappers/WishlistPersistenceMapper";

import { AppError } from "../../shared/errors/AppError";
import { HttpStatusCode } from "../../shared/enums/HttpStatusCode";

export class MongoWishlistRepository
    extends BaseRepository<WishlistDocument>
    implements IWishlistRepository {

    constructor() {
        super(WishlistModel);
    }

    async create(wishlist: Wishlist): Promise<Wishlist> {
        try {
            const data =
                WishlistPersistenceMapper.toPersistence(wishlist);

            const document =
                await this.createDocument(data);

            return WishlistPersistenceMapper.toDomain(document);
        } catch (error: unknown) {
            if (
                typeof error === "object" &&
                error !== null &&
                "code" in error &&
                error.code === 11000
            ) {
                throw new AppError(
                    "Course is already in your wishlist",
                    HttpStatusCode.CONFLICT,
                );
            }

            throw error;
        }
    }

    async findByUserAndCourse(
        userId: string,
        courseId: string,
    ): Promise<Wishlist | null> {
        const document = await this.findOneDocument({
            userId: new Types.ObjectId(userId),
            courseId: new Types.ObjectId(courseId),
        });

        return document
            ? WishlistPersistenceMapper.toDomain(document)
            : null;
    }

    async findByUserId(
        userId: string,
    ): Promise<Wishlist[]> {
        const documents = await this.model
            .find({
                userId: new Types.ObjectId(userId),
            })
            .sort({
                createdAt: -1,
                _id: -1,
            })
            .exec();

        return documents.map(
            WishlistPersistenceMapper.toDomain,
        );
    }

    async deleteByUserAndCourse(
        userId: string,
        courseId: string,
    ): Promise<boolean> {
        const result = await this.model.deleteOne({
            userId: new Types.ObjectId(userId),
            courseId: new Types.ObjectId(courseId),
        }).exec();

        return result.deletedCount > 0;
    }
}