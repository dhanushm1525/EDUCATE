import { Wishlist } from "../../domain/entities/Wishlist";

export class WishlistCreationMapper {
    static toEntity(
        userId: string,
        courseId: string,
    ): Wishlist {
        const now = new Date();

        return {
            userId,
            courseId,
            createdAt: now,
            updatedAt: now,
        };
    }
}