import { Wishlist } from "../../domain/entities/Wishlist";

import { WishlistDocument } from "../database/models/WishlistModel";

export class WishlistPersistenceMapper {
    static toPersistence(wishlist: Wishlist) {
        return {
            userId: wishlist.userId,
            courseId: wishlist.courseId,
        };
    }

    static toDomain(document: WishlistDocument): Wishlist {
        return {
            wishlistId: document._id.toString(),

            userId: document.userId.toString(),
            courseId: document.courseId.toString(),

            createdAt: document.createdAt,
            updatedAt: document.updatedAt,
        };
    }
}