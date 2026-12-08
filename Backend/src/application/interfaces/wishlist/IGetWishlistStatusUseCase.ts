import { WishlistStatusDTO } from "../../dtos/wishlist/WishlistStatusDTO";

export interface IGetWishlistStatusUseCase {
    execute(
        userId: string,
        courseId: string,
    ): Promise<WishlistStatusDTO>;
}