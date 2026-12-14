import { apiClient } from "./apiClient";

import { API_ROUTES } from "../constants/apiRoutes";

import type {
    LiveSession,
    LiveSessionApiResponse,
    LiveSessionListResult,
    TeacherLiveSessionFilters,
    CreateLiveSessionRequest,
    UpdateLiveSessionRequest,
    CancelLiveSessionRequest,
    CancelLiveSessionResult,
    LiveSessionPaginationQuery,
    LiveSessionAttendanceListResult,
} from "../types/liveSession";

export const teacherLiveSessionService = {
    // ============================================
    // CREATE LIVE SESSION
    // ============================================

    create: async (
        payload: CreateLiveSessionRequest,
    ): Promise<LiveSession> => {

        const response = await apiClient.post<
            LiveSessionApiResponse<LiveSession>
        >(
            API_ROUTES.teacherLiveSessions.base,
            payload,
        );

        return response.data.data;
    },

    // ============================================
    // GET MY LIVE SESSIONS
    // ============================================

    getMine: async (
        filters: TeacherLiveSessionFilters = {},
    ): Promise<LiveSessionListResult> => {

        const response = await apiClient.get<
            LiveSessionApiResponse<LiveSessionListResult>
        >(
            API_ROUTES.teacherLiveSessions.base,
            {
                params: filters,
            },
        );

        return response.data.data;
    },

    // ============================================
    // GET LIVE SESSION DETAILS
    // ============================================

    getById: async (
        liveSessionId: string,
    ): Promise<LiveSession> => {

        const response = await apiClient.get<
            LiveSessionApiResponse<LiveSession>
        >(
            API_ROUTES.teacherLiveSessions.byId(
                liveSessionId,
            ),
        );

        return response.data.data;
    },

    // ============================================
    // UPDATE LIVE SESSION
    // ============================================

    update: async (
        liveSessionId: string,
        payload: UpdateLiveSessionRequest,
    ): Promise<LiveSession> => {

        const response = await apiClient.patch<
            LiveSessionApiResponse<LiveSession>
        >(
            API_ROUTES.teacherLiveSessions.byId(
                liveSessionId,
            ),
            payload,
        );

        return response.data.data;
    },

    // ============================================
    // PUBLISH LIVE SESSION
    // ============================================

    publish: async (
        liveSessionId: string,
    ): Promise<LiveSession> => {

        const response = await apiClient.patch<
            LiveSessionApiResponse<LiveSession>
        >(
            API_ROUTES.teacherLiveSessions.publish(
                liveSessionId,
            ),
        );

        return response.data.data;
    },

    // ============================================
    // CANCEL LIVE SESSION
    // ============================================

    cancel: async (
        liveSessionId: string,
        payload: CancelLiveSessionRequest,
    ): Promise<CancelLiveSessionResult> => {

        const response = await apiClient.patch<
            LiveSessionApiResponse<CancelLiveSessionResult>
        >(
            API_ROUTES.teacherLiveSessions.cancel(
                liveSessionId,
            ),
            payload,
        );

        return response.data.data;
    },

    // ============================================
    // START LIVE SESSION
    // ============================================

    start: async (
        liveSessionId: string,
    ): Promise<LiveSession> => {
        const response = await apiClient.patch<
            LiveSessionApiResponse<LiveSession>
        >(
            API_ROUTES.teacherLiveSessions.start(
                liveSessionId,
            ),
        );

        return response.data.data;
    },

    // ============================================
    // END LIVE SESSION
    // ============================================

    end: async (
        liveSessionId: string,
    ): Promise<LiveSession> => {
        const response = await apiClient.patch<
            LiveSessionApiResponse<LiveSession>
        >(
            API_ROUTES.teacherLiveSessions.end(
                liveSessionId,
            ),
        );

        return response.data.data;
    },

    // ============================================
    // GET LIVE SESSION ATTENDANCE
    // ============================================

    getAttendance: async (
        liveSessionId: string,
        query: LiveSessionPaginationQuery = {},
    ): Promise<LiveSessionAttendanceListResult> => {

        const response = await apiClient.get<
            LiveSessionApiResponse<LiveSessionAttendanceListResult>
        >(
            API_ROUTES.teacherLiveSessions.attendance(
                liveSessionId,
            ),
            {
                params: query,
            },
        );

        return response.data.data;
    },
};