import { create } from "zustand";

import type { Course } from "../types/course";
import type { WishlistItem } from "../types/wishlist";

import { wishlistService } from "../services/wishlist.service";

import { useAuthStore } from "./authStore";
import { useToastStore } from "./toastStore";

import { getApiErrorMessage } from "../utils/apiError";

interface WishlistState {
    userId: string | null;

    items: WishlistItem[];

    isLoading: boolean;
    isInitialized: boolean;

    error: string | null;

    pendingCourseIds: string[];

    fetchWishlist: (force?: boolean) => Promise<void>;

    addToWishlist: (course: Course) => Promise<void>;

    removeFromWishlist: (courseId: string) => Promise<void>;

    toggleWishlist: (course: Course) => Promise<void>;

    removeEnrolledCourse: (
        userId: string,
        courseId: string,
    ) => void;

    reset: (userId?: string | null) => void;
}

let sessionController = new AbortController();

export const useWishlistStore = create<WishlistState>(
    (set, get) => ({

        userId: null,

        items: [],

        isLoading: false,
        isInitialized: false,

        error: null,

        pendingCourseIds: [],

        // ============================================
        // FETCH WISHLIST
        // ============================================

        fetchWishlist: async (force = false) => {

            const {
                userId,
                isLoading,
                isInitialized,
                pendingCourseIds,
            } = get();

            if (
                !userId ||
                isLoading ||
                pendingCourseIds.length > 0
            ) {
                return;
            }

            if (isInitialized && !force) {
                return;
            }

            const signal = sessionController.signal;

            set({
                isLoading: true,
                error: null,
            });

            try {
                const items =
                    await wishlistService.getMyWishlist(signal);

                if (signal.aborted) {
                    return;
                }

                set({
                    items,
                    isInitialized: true,
                });

            } catch (error) {

                if (signal.aborted) {
                    return;
                }

                set({
                    error: getApiErrorMessage(error),
                });

            } finally {

                if (!signal.aborted) {
                    set({ isLoading: false });
                }
            }
        },

        // ============================================
        // ADD TO WISHLIST
        // ============================================

        addToWishlist: async (course) => {

            const courseId = course.courseId;

            const {
                userId,
                items,
                pendingCourseIds,
                isLoading,
                isInitialized,
            } = get();

            if (
                !userId ||
                !courseId ||
                isLoading ||
                !isInitialized ||
                pendingCourseIds.includes(courseId)
            ) {
                return;
            }

            const alreadySaved = items.some(
                (item) =>
                    item.course.courseId === courseId,
            );

            if (alreadySaved) {
                return;
            }

            const signal = sessionController.signal;

            set((state) => ({
                pendingCourseIds: [
                    ...state.pendingCourseIds,
                    courseId,
                ],
            }));

            try {
                const result =
                    await wishlistService.addToWishlist(
                        courseId,
                        signal,
                    );

                if (signal.aborted) {
                    return;
                }

                const item: WishlistItem = {
                    wishlistId: result.wishlistId,
                    course,
                    createdAt: result.createdAt,
                };

                set((state) => ({
                    items: [item, ...state.items],
                }));

                useToastStore.getState().addToast(
                    "Course added to wishlist",
                    "success",
                );

            } catch {

                // API errors are handled by apiClient.

            } finally {

                if (!signal.aborted) {
                    set((state) => ({
                        pendingCourseIds:
                            state.pendingCourseIds.filter(
                                (id) => id !== courseId,
                            ),
                    }));
                }
            }
        },

        // ============================================
        // REMOVE FROM WISHLIST
        // ============================================

        removeFromWishlist: async (courseId) => {

            const {
                userId,
                pendingCourseIds,
                isLoading,
                isInitialized,
            } = get();

            if (
                !userId ||
                isLoading ||
                !isInitialized ||
                pendingCourseIds.includes(courseId)
            ) {
                return;
            }

            const signal = sessionController.signal;

            set((state) => ({
                pendingCourseIds: [
                    ...state.pendingCourseIds,
                    courseId,
                ],
            }));

            try {
                await wishlistService.removeFromWishlist(
                    courseId,
                    signal,
                );

                if (signal.aborted) {
                    return;
                }

                set((state) => ({
                    items: state.items.filter(
                        (item) =>
                            item.course.courseId !== courseId,
                    ),
                }));

                useToastStore.getState().addToast(
                    "Course removed from wishlist",
                    "success",
                );

            } catch {

                // API errors are handled by apiClient.

            } finally {

                if (!signal.aborted) {
                    set((state) => ({
                        pendingCourseIds:
                            state.pendingCourseIds.filter(
                                (id) => id !== courseId,
                            ),
                    }));
                }
            }
        },

        // ============================================
        // TOGGLE WISHLIST
        // ============================================

        toggleWishlist: async (course) => {

            const isWishlisted = get().items.some(
                (item) =>
                    item.course.courseId === course.courseId,
            );

            if (isWishlisted) {

                await get().removeFromWishlist(
                    course.courseId,
                );

                return;
            }

            await get().addToWishlist(course);
        },

        // ============================================
        // ENROLLMENT SYNCHRONIZATION
        // ============================================

        removeEnrolledCourse: (userId, courseId) => {

            // Prevent changes to another user's wishlist.
            if (get().userId !== userId) {
                return;
            }

            // Cancel outstanding requests to prevent
            // stale responses from restoring old data.
            sessionController.abort();

            sessionController = new AbortController();

            set((state) => ({
                items: state.items.filter(
                    (item) =>
                        item.course.courseId !== courseId,
                ),

                pendingCourseIds: [],

                isLoading: false,

                isInitialized: false,

                error: null,
            }));

            // Reload authoritative wishlist data.
            void get().fetchWishlist(true);
        },

        // ============================================
        // RESET WISHLIST
        // ============================================

        reset: (userId = null) => {

            sessionController.abort();

            sessionController = new AbortController();

            set({
                userId,

                items: [],

                isLoading: false,
                isInitialized: false,

                error: null,

                pendingCourseIds: [],
            });
        },
    }),
);

// ============================================
// AUTHENTICATION SYNCHRONIZATION
// ============================================

const getLearnerId = (
    state: ReturnType<typeof useAuthStore.getState>,
): string | null => {

    if (!state.isAuthenticated || !state.user) {
        return null;
    }

    if (
        state.user.role !== "student" &&
        state.user.role !== "teacher"
    ) {
        return null;
    }

    return state.user.id;
};

// Initialize wishlist ownership.
useWishlistStore.getState().reset(
    getLearnerId(useAuthStore.getState()),
);

// Synchronize wishlist when authentication changes.
useAuthStore.subscribe((state, previousState) => {

    const currentUserId = getLearnerId(state);

    const previousUserId = getLearnerId(previousState);

    if (currentUserId !== previousUserId) {

        useWishlistStore.getState().reset(
            currentUserId,
        );
    }
});