import { Wishlist } from "../../domain/entities/Wishlist";

import { WishlistResponseDTO } from "../dtos/wishlist/WishlistResponseDTO";

export class WishlistResponseMapper {
    static toDTO(
        wishlist: Wishlist,
    ): WishlistResponseDTO {
        if (!wishlist.wishlistId) {
            throw new Error(
                "Persisted wishlist must have an ID",
            );
        }

        return {
            wishlistId: wishlist.wishlistId,
            courseId: wishlist.courseId,
            createdAt: wishlist.createdAt.toISOString(),
        };
    }
}