import {
    useCallback,
    useEffect,
    useMemo,
    useState,
} from "react";

import { getApiErrorMessage } from "../utils/apiError";

// ============================================
// TYPES
// ============================================

type FinanceFetcher<T> = (
    signal: AbortSignal,
) => Promise<T>;

interface FinanceQueryResult<T> {

    request: object;

    data: T | null;

    errorMessage: string | null;
}

// ============================================
// REUSABLE FINANCIAL QUERY HOOK
// ============================================

export function useFinanceQuery<T>(
    fetcher: FinanceFetcher<T>,
    enabled = true,
) {

    const [refreshKey, setRefreshKey] =
        useState(0);

    const [result, setResult] =
        useState<FinanceQueryResult<T> | null>(
            null,
        );

    // ============================================
    // CURRENT REQUEST IDENTITY
    // ============================================

    const request = useMemo(
        () => ({
            fetcher,
            enabled,
            refreshKey,
        }),
        [
            fetcher,
            enabled,
            refreshKey,
        ],
    );

    // ============================================
    // REFRESH
    // ============================================

    const refresh = useCallback(() => {

        setRefreshKey(
            previous => previous + 1,
        );

    }, []);

    // ============================================
    // FETCH DATA
    // ============================================

    useEffect(() => {

        if (!request.enabled) {

            return;
        }

        const controller =
            new AbortController();

        const fetchData = async () => {

            try {

                const data =
                    await request.fetcher(
                        controller.signal,
                    );

                if (!controller.signal.aborted) {

                    setResult({

                        request,

                        data,

                        errorMessage: null,
                    });
                }

            } catch (error) {

                if (!controller.signal.aborted) {

                    setResult({

                        request,

                        data: null,

                        errorMessage:
                            getApiErrorMessage(error),
                    });
                }
            }
        };

        void fetchData();

        // ============================================
        // CANCEL OUTDATED REQUEST
        // ============================================

        return () => {

            controller.abort();
        };

    }, [request]);

    // ============================================
    // DERIVE CURRENT QUERY STATE
    // ============================================

    const currentResult =
        enabled && result?.request === request

            ? result

            : null;

    const data =
        currentResult?.data ?? null;

    const errorMessage =
        currentResult?.errorMessage ?? null;

    const isLoading =
        enabled && currentResult === null;

    // ============================================
    // RETURN QUERY STATE
    // ============================================

    return {

        data,

        isLoading,

        errorMessage,

        refresh,
    };
}