import {
    useCallback,
    useEffect,
    useRef,
    useState,
} from "react";

import { reviewService } from "../services/review.service";
import { getApiErrorMessage } from "../utils/apiError";

import type {
    CourseReviewsResult,
    ReviewRecord,
    CreateReviewInput,
    UpdateReviewInput,
} from "../types/review";

interface UseCourseReviewsOptions {
    courseId: string;
    canReview: boolean;
    userId?: string;
}

const PAGE_SIZE = 10;

export function useCourseReviews({
    courseId,
    canReview,
    userId,
}: UseCourseReviewsOptions) {
    const [result, setResult] =
        useState<CourseReviewsResult | null>(null);

    const [myReview, setMyReview] =
        useState<ReviewRecord | null>(null);

    const [page, setPage] = useState(1);

    const [isLoading, setIsLoading] = useState(true);

    const [isMyReviewLoading, setIsMyReviewLoading] =
        useState(false);

    const [isSubmitting, setIsSubmitting] =
        useState(false);

    const [errorMessage, setErrorMessage] =
        useState<string | null>(null);

    const [myReviewError, setMyReviewError] =
        useState<string | null>(null);

    const [mutationError, setMutationError] =
        useState<string | null>(null);

    const [refreshVersion, setRefreshVersion] =
        useState(0);

    const mutationLock = useRef(false);

    // ============================================
    // PUBLIC COURSE REVIEWS
    // ============================================

    useEffect(() => {
        const controller = new AbortController();

        const loadReviews = async (): Promise<void> => {
            try {
                setIsLoading(true);
                setErrorMessage(null);

                const data =
                    await reviewService.getByCourse(
                        courseId,
                        page,
                        PAGE_SIZE,
                        controller.signal,
                    );

                if (controller.signal.aborted) return;

                const lastPage = Math.max(
                    1,
                    data.pagination.totalPages,
                );

                if (page > lastPage) {
                    setPage(lastPage);
                    return;
                }

                setResult(data);
            } catch (error: unknown) {
                if (!controller.signal.aborted) {
                    setErrorMessage(
                        getApiErrorMessage(error),
                    );
                }
            } finally {
                if (!controller.signal.aborted) {
                    setIsLoading(false);
                }
            }
        };

        void loadReviews();

        return () => {
            controller.abort();
        };
    }, [courseId, page, refreshVersion]);

    // ============================================
    // CURRENT LEARNER REVIEW
    // ============================================

    useEffect(() => {
        const controller = new AbortController();

        const loadMyReview = async (): Promise<void> => {
            setMyReview(null);
            setMyReviewError(null);

            if (!canReview || !userId) {
                setIsMyReviewLoading(false);
                return;
            }

            try {
                setIsMyReviewLoading(true);

                const review =
                    await reviewService.getMine(
                        courseId,
                        controller.signal,
                    );

                if (!controller.signal.aborted) {
                    setMyReview(review);
                }
            } catch (error: unknown) {
                if (!controller.signal.aborted) {
                    setMyReviewError(
                        getApiErrorMessage(error),
                    );
                }
            } finally {
                if (!controller.signal.aborted) {
                    setIsMyReviewLoading(false);
                }
            }
        };

        void loadMyReview();

        return () => {
            controller.abort();
        };
    }, [
        courseId,
        canReview,
        userId,
        refreshVersion,
    ]);

    // ============================================
    // REFRESH
    // ============================================

    const refreshReviews = useCallback(() => {
        setRefreshVersion((previous) => previous + 1);
    }, []);

    // ============================================
    // SHARED MUTATION HANDLER
    // ============================================

    const executeMutation = async (
        operation: () => Promise<void>,
    ): Promise<boolean> => {
        if (mutationLock.current || !canReview) {
            return false;
        }

        mutationLock.current = true;

        try {
            setIsSubmitting(true);
            setMutationError(null);

            await operation();

            refreshReviews();

            return true;
        } catch (error: unknown) {
            setMutationError(
                getApiErrorMessage(error),
            );

            return false;
        } finally {
            mutationLock.current = false;
            setIsSubmitting(false);
        }
    };

    // ============================================
    // CREATE REVIEW
    // ============================================

    const createReview = async (
        input: CreateReviewInput,
    ): Promise<boolean> => {
        if (
            myReview ||
            isMyReviewLoading ||
            myReviewError
        ) {
            return false;
        }

        return executeMutation(async () => {
            const review = await reviewService.create(
                courseId,
                input,
            );

            setMyReview(review);
            setPage(1);
        });
    };

    // ============================================
    // UPDATE REVIEW
    // ============================================

    const updateReview = async (
        input: UpdateReviewInput,
    ): Promise<boolean> => {
        if (!myReview) return false;

        const reviewId = myReview.reviewId;

        return executeMutation(async () => {
            const review = await reviewService.update(
                reviewId,
                input,
            );

            setMyReview(review);
        });
    };

    // ============================================
    // DELETE REVIEW
    // ============================================

    const deleteReview = async (): Promise<boolean> => {
        if (!myReview) return false;

        const reviewId = myReview.reviewId;

        return executeMutation(async () => {
            await reviewService.delete(reviewId);

            setMyReview(null);
        });
    };

    // ============================================
    // PAGINATION
    // ============================================

    const changePage = (nextPage: number): void => {
        if (!Number.isInteger(nextPage)) return;
        if (nextPage < 1) return;

        const totalPages =
            result?.pagination.totalPages ?? 1;

        if (nextPage > Math.max(1, totalPages)) {
            return;
        }

        setPage(nextPage);
    };

    return {
        reviews: result?.reviews ?? [],
        averageRating: result?.averageRating ?? 0,
        totalReviews: result?.totalReviews ?? 0,

        pagination: result?.pagination ?? null,

        myReview,
        page,

        isLoading,
        isMyReviewLoading,
        isSubmitting,

        errorMessage,
        myReviewError,
        mutationError,

        createReview,
        updateReview,
        deleteReview,

        changePage,
        refreshReviews,
    };
}