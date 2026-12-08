import { WishlistItemDTO } from "../../dtos/wishlist/WishlistItemDTO";

export interface IGetMyWishlistUseCase {
    execute(
        userId: string,
    ): Promise<WishlistItemDTO[]>;
}