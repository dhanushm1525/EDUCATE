import type { Course } from "./course";

export interface WishlistResponse {
    wishlistId: string;
    courseId: string;
    createdAt: string;
}

export interface WishlistItem {
    wishlistId: string;
    course: Course;
    createdAt: string;
}

export interface WishlistStatus {
    courseId: string;
    isWishlisted: boolean;
}

export interface WishlistApiResponse<T> {
    success: boolean;
    message?: string;
    data: T;
}

export interface RemoveWishlistResponse {
    success: boolean;
    message: string;
}