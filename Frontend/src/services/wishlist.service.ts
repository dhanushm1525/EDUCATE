import { apiClient } from "./apiClient";

import { API_ROUTES } from "../constants/apiRoutes";

import type {
    WishlistResponse,
    WishlistItem,
    WishlistStatus,
    WishlistApiResponse,
    RemoveWishlistResponse,
} from "../types/wishlist";

export const wishlistService = {

    addToWishlist: async (
        courseId: string,
        signal?: AbortSignal,
    ): Promise<WishlistResponse> => {

        const response = await apiClient.post<
            WishlistApiResponse<WishlistResponse>
        >(
            API_ROUTES.wishlist.add(courseId),
            undefined,
            { signal },
        );

        return response.data.data;
    },

    removeFromWishlist: async (
        courseId: string,
        signal?: AbortSignal,
    ): Promise<void> => {

        await apiClient.delete<RemoveWishlistResponse>(
            API_ROUTES.wishlist.remove(courseId),
            { signal },
        );
    },

    getMyWishlist: async (
        signal?: AbortSignal,
    ): Promise<WishlistItem[]> => {

        const response = await apiClient.get<
            WishlistApiResponse<WishlistItem[]>
        >(
            API_ROUTES.wishlist.getMine,
            { signal },
        );

        return response.data.data;
    },

    getWishlistStatus: async (
        courseId: string,
        signal?: AbortSignal,
    ): Promise<WishlistStatus> => {

        const response = await apiClient.get<
            WishlistApiResponse<WishlistStatus>
        >(
            API_ROUTES.wishlist.getStatus(courseId),
            { signal },
        );

        return response.data.data;
    },
};