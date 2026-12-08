import { IWishlistRepository } from "../../../domain/repositories/courseRepositories/IWishlistRepository";

import { IGetWishlistStatusUseCase } from "../../interfaces/wishlist/IGetWishlistStatusUseCase";

import { WishlistStatusDTO } from "../../dtos/wishlist/WishlistStatusDTO";

export class GetWishlistStatusUseCase
    implements IGetWishlistStatusUseCase {

    constructor(
        private readonly _wishlistRepository: IWishlistRepository,
    ) {}

    async execute(
        userId: string,
        courseId: string,
    ): Promise<WishlistStatusDTO> {

        const wishlist =
            await this._wishlistRepository.findByUserAndCourse(
                userId,
                courseId,
            );

        return {
            courseId,
            isWishlisted: wishlist !== null,
        };
    }
}