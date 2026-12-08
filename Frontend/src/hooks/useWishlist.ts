import { useEffect } from "react";

import { useWishlistStore } from "../store/wishlistStore";

export function useWishlist() {

    const userId = useWishlistStore(
        (state) => state.userId,
    );

    const fetchWishlist = useWishlistStore(
        (state) => state.fetchWishlist,
    );

    useEffect(() => {

        if (userId) {
            void fetchWishlist();
        }

    }, [userId, fetchWishlist]);
}