import { WishlistResponseDTO } from "../../dtos/wishlist/WishlistResponseDTO";

export interface IAddToWishlistUseCase {
    execute(
        userId: string,
        courseId: string,
    ): Promise<WishlistResponseDTO>;
}