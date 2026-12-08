export interface IRemoveFromWishlistUseCase {
    execute(
        userId: string,
        courseId: string,
    ): Promise<void>;
}