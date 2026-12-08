import { useCallback, useEffect, useState } from "react";

import { reviewService } from "../services/review.service";
import { useToastStore } from "../store/toastStore";
import { getApiErrorMessage } from "../utils/apiError";

import type {
    AdminReview,
    ReviewPagination,
} from "../types/review";

const PAGE_LIMIT = 10;

export function useAdminReviews() {
    const [reviews, setReviews] = useState<AdminReview[]>([]);

    const [page, setPage] = useState(1);

    const [pagination, setPagination] =
        useState<ReviewPagination>({
            page: 1,
            limit: PAGE_LIMIT,
            total: 0,
            totalPages: 0,
        });

    const [isLoading, setIsLoading] = useState(true);

    const [errorMessage, setErrorMessage] =
        useState<string | null>(null);

    const [deletingReviewId, setDeletingReviewId] =
        useState<string | null>(null);

    const [refreshKey, setRefreshKey] = useState(0);

    const addToast = useToastStore((state) => state.addToast);

    // ============================================
    // FETCH REVIEWS
    // ============================================

    useEffect(() => {
        let cancelled = false;

        const loadReviews = async (): Promise<void> => {
            setIsLoading(true);
            setErrorMessage(null);

            try {
                const result = await reviewService.getAll(
                    page,
                    PAGE_LIMIT,
                );

                if (cancelled) return;

                const lastPage = Math.max(
                    1,
                    result.pagination.totalPages,
                );

                if (page > lastPage) {
                    setPage(lastPage);
                    return;
                }

                setReviews(result.reviews);
                setPagination(result.pagination);
            } catch (error: unknown) {
                if (!cancelled) {
                    setErrorMessage(getApiErrorMessage(error));
                }
            } finally {
                if (!cancelled) {
                    setIsLoading(false);
                }
            }
        };

        void loadReviews();

        return () => {
            cancelled = true;
        };
    }, [page, refreshKey]);

    // ============================================
    // REFRESH
    // ============================================

    const refresh = useCallback(() => {
        setRefreshKey((current) => current + 1);
    }, []);

    // ============================================
    // PAGINATION
    // ============================================

    const changePage = (nextPage: number): void => {
        if (
            isLoading ||
            deletingReviewId ||
            nextPage < 1 ||
            nextPage > pagination.totalPages
        ) {
            return;
        }

        setPage(nextPage);
    };

    // ============================================
    // DELETE REVIEW
    // ============================================

    const deleteReview = async (
        reviewId: string,
    ): Promise<boolean> => {
        if (deletingReviewId || isLoading) {
            return false;
        }

        setDeletingReviewId(reviewId);

        try {
            await reviewService.adminDelete(reviewId);

            addToast(
                "Review removed successfully.",
                "success",
            );

            refresh();

            return true;
        } catch {
            // API client handles error notifications.
            return false;
        } finally {
            setDeletingReviewId(null);
        }
    };

    return {
        reviews,
        pagination,
        isLoading,
        errorMessage,
        deletingReviewId,
        refresh,
        changePage,
        deleteReview,
    };
}