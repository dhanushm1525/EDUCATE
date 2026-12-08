import { apiClient } from "./apiClient";
import { API_ROUTES } from "../constants/apiRoutes";

import type {
    ReviewRecord,
    CreateReviewInput,
    UpdateReviewInput,
    CourseReviewsResult,
    AdminReviewsResult,
    ReviewApiResponse,
    DeleteReviewResponse,
} from "../types/review";

export const reviewService = {
    create: async (
        courseId: string,
        input: CreateReviewInput,
    ): Promise<ReviewRecord> => {
        const response = await apiClient.post<
            ReviewApiResponse<ReviewRecord>
        >(
            API_ROUTES.reviews.create(courseId),
            input,
        );

        return response.data.data;
    },

    getByCourse: async (
        courseId: string,
        page = 1,
        limit = 10,
        signal?: AbortSignal,
    ): Promise<CourseReviewsResult> => {
        const response = await apiClient.get<
            ReviewApiResponse<CourseReviewsResult>
        >(
            API_ROUTES.reviews.getByCourse(courseId),
            {
                params: { page, limit },
                signal,
            },
        );

        return response.data.data;
    },

    getMine: async (
        courseId: string,
        signal?: AbortSignal,
    ): Promise<ReviewRecord | null> => {
        const response = await apiClient.get<
            ReviewApiResponse<ReviewRecord | null>
        >(
            API_ROUTES.reviews.getMine(courseId),
            { signal },
        );

        return response.data.data;
    },

    update: async (
        reviewId: string,
        input: UpdateReviewInput,
    ): Promise<ReviewRecord> => {
        const response = await apiClient.patch<
            ReviewApiResponse<ReviewRecord>
        >(
            API_ROUTES.reviews.update(reviewId),
            input,
        );

        return response.data.data;
    },

    delete: async (
        reviewId: string,
    ): Promise<void> => {
        await apiClient.delete<DeleteReviewResponse>(
            API_ROUTES.reviews.delete(reviewId),
        );
    },

    getAll: async (
        page = 1,
        limit = 10,
        signal?: AbortSignal,
    ): Promise<AdminReviewsResult> => {
        const response = await apiClient.get<
            ReviewApiResponse<AdminReviewsResult>
        >(
            API_ROUTES.reviews.getAll,
            {
                params: { page, limit },
                signal,
            },
        );

        return response.data.data;
    },

    adminDelete: async (
        reviewId: string,
    ): Promise<void> => {
        await apiClient.delete<DeleteReviewResponse>(
            API_ROUTES.reviews.adminDelete(reviewId),
        );
    },
};