import { Wishlist } from "../../domain/entities/Wishlist";

import { CourseResponseDTO } from "../dtos/courses/CourseResponseDTO";
import { WishlistItemDTO } from "../dtos/wishlist/WishlistItemDTO";

export class WishlistItemMapper {

    static toDTO(
        wishlist: Wishlist,
        course: CourseResponseDTO,
    ): WishlistItemDTO {

        if (!wishlist.wishlistId) {
            throw new Error(
                "Persisted wishlist must have an ID",
            );
        }

        return {
            wishlistId: wishlist.wishlistId,

            course,

            createdAt: wishlist.createdAt.toISOString(),
        };
    }
}