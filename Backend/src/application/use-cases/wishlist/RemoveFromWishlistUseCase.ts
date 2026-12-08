import { IWishlistRepository } from "../../../domain/repositories/courseRepositories/IWishlistRepository";

import { IRemoveFromWishlistUseCase } from "../../interfaces/wishlist/IRemoveFromWishlistUseCase";

import { AppError } from "../../../shared/errors/AppError";
import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class RemoveFromWishlistUseCase
    implements IRemoveFromWishlistUseCase {

    constructor(
        private readonly _wishlistRepository: IWishlistRepository,
    ) { }

    async execute(
        userId: string,
        courseId: string,
    ): Promise<void> {

        const deleted =
            await this._wishlistRepository.deleteByUserAndCourse(
                userId,
                courseId,
            );

        if (!deleted) {
            throw new AppError(
                "Course not found in your wishlist",
                HttpStatusCode.NOT_FOUND,
            );
        }
    }
}