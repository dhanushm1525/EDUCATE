import { Wishlist } from "../../entities/Wishlist";

export interface IWishlistRepository {
    create(wishlist: Wishlist): Promise<Wishlist>;

    findByUserAndCourse(
        userId: string,
        courseId: string,
    ): Promise<Wishlist | null>;

    findByUserId(
        userId: string,
    ): Promise<Wishlist[]>;

    deleteByUserAndCourse(
        userId: string,
        courseId: string,
    ): Promise<boolean>;
}