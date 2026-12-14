import { useEffect, useState } from "react";

import { teacherLiveSessionService } from "../services/teacherLiveSession.service";

import { getApiErrorMessage } from "../utils/apiError";

import type {
    LiveSessionListResult,
    TeacherLiveSessionFilters,
} from "../types/liveSession";

type TeacherLiveSessionQuery = Pick<
    TeacherLiveSessionFilters,
    "page" | "limit" | "search" | "status"
>;

interface LiveSessionRequestState {
    queryKey: string;

    result: LiveSessionListResult | null;

    error: string | null;
}

export function useTeacherLiveSessions(
    filters: TeacherLiveSessionQuery = {},
) {
    const {
        page = 1,
        limit = 9,
        search = "",
        status,
    } = filters;

    const [refreshKey, setRefreshKey] = useState(0);

    const [requestState, setRequestState] =
        useState<LiveSessionRequestState | null>(null);

    const queryKey = JSON.stringify({
        page,
        limit,
        search,
        status,
        refreshKey,
    });

    useEffect(() => {
        let cancelled = false;

        const fetchSessions = async () => {
            try {
                const result =
                    await teacherLiveSessionService.getMine({
                        page,

                        limit,

                        search: search.trim() || undefined,

                        status,
                    });

                if (!cancelled) {
                    setRequestState({
                        queryKey,

                        result,

                        error: null,
                    });
                }
            } catch (error: unknown) {
                if (!cancelled) {
                    setRequestState({
                        queryKey,

                        result: null,

                        error: getApiErrorMessage(error),
                    });
                }
            }
        };

        void fetchSessions();

        return () => {
            cancelled = true;
        };
    }, [page, limit, search, status, queryKey]);

    const isLoading =
        requestState?.queryKey !== queryKey;

    const result = isLoading
        ? null
        : requestState?.result ?? null;

    const error = isLoading
        ? null
        : requestState?.error ?? null;

    const refresh = () => {
        setRefreshKey((current) => current + 1);
    };

    return {
        sessions: result?.sessions ?? [],

        pagination: result?.pagination ?? null,

        isLoading,

        error,

        refresh,
    };
}