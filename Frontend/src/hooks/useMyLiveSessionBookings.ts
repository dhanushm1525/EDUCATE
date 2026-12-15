import { useEffect, useState } from "react";

import { liveSessionService } from "../services/liveSession.service";

import { getApiErrorMessage } from "../utils/apiError";

import type {
    MyLiveSessionBooking,
    MyLiveSessionBookingFilters,
} from "../types/learnerLiveSession";

import type { LiveSessionPagination } from "../types/liveSession";

interface BookingRequestState {
    requestKey: string | null;

    bookings: MyLiveSessionBooking[];

    pagination: LiveSessionPagination | null;

    errorMessage: string | null;
}

export function useMyLiveSessionBookings(
    filters: MyLiveSessionBookingFilters,
) {
    const {
        page = 1,

        limit = 10,

        status,
    } = filters;

    const [refreshKey, setRefreshKey] = useState(0);

    const requestKey =
        `${page}:${limit}:${status ?? "all"}:${refreshKey}`;

    const [requestState, setRequestState] =
        useState<BookingRequestState>({
            requestKey: null,

            bookings: [],

            pagination: null,

            errorMessage: null,
        });

    const isLoading =
        requestState.requestKey !== requestKey;

    // ============================================
    // FETCH BOOKINGS
    // ============================================

    useEffect(() => {
        let isActive = true;

        const fetchBookings = async (): Promise<void> => {
            try {
                const result =
                    await liveSessionService.getMyBookings({
                        page,

                        limit,

                        status,
                    });

                if (!isActive) {
                    return;
                }

                setRequestState({
                    requestKey,

                    bookings: result.bookings,

                    pagination: result.pagination,

                    errorMessage: null,
                });
            } catch (error: unknown) {
                if (!isActive) {
                    return;
                }

                setRequestState({
                    requestKey,

                    bookings: [],

                    pagination: null,

                    errorMessage: getApiErrorMessage(error),
                });
            }
        };

        void fetchBookings();

        return () => {
            isActive = false;
        };
    }, [page, limit, status, requestKey]);

    // ============================================
    // REFRESH
    // ============================================

    const refresh = (): void => {
        setRefreshKey((previous) => previous + 1);
    };

    return {
        bookings: isLoading
            ? []
            : requestState.bookings,

        pagination: isLoading
            ? null
            : requestState.pagination,

        errorMessage: isLoading
            ? null
            : requestState.errorMessage,

        isLoading,

        refresh,
    };
}