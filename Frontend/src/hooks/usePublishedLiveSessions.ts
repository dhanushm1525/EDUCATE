import { useEffect, useState } from "react";

import { liveSessionService } from "../services/liveSession.service";

import { getApiErrorMessage } from "../utils/apiError";

import type {
  PublicLiveSessionFilters,
  PublicLiveSessionListResult,
} from "../types/learnerLiveSession";

// ============================================
// REQUEST STATE
// ============================================

interface PublishedLiveSessionsState {
  requestKey: string;

  result: PublicLiveSessionListResult | null;

  error: string | null;
}

// ============================================
// PUBLISHED LIVE SESSION HOOK
// ============================================

export function usePublishedLiveSessions(filters: PublicLiveSessionFilters) {
  const [refreshKey, setRefreshKey] = useState(0);

  const [loadState, setLoadState] = useState<PublishedLiveSessionsState | null>(null);

  const requestKey = `${JSON.stringify(filters)}:${refreshKey}`;

  // ============================================
  // FETCH PUBLISHED SESSIONS
  // ============================================

  useEffect(() => {
    let cancelled = false;

    const loadSessions = async (): Promise<void> => {
      try {
        const result = await liveSessionService.getPublished(filters);

        if (cancelled) {
          return;
        }

        setLoadState({
          requestKey,

          result,

          error: null,
        });
      } catch (error: unknown) {
        if (cancelled) {
          return;
        }

        setLoadState({
          requestKey,

          result: null,

          error: getApiErrorMessage(error),
        });
      }
    };

    void loadSessions();

    return () => {
      cancelled = true;
    };
  }, [filters, requestKey]);

  // ============================================
  // DERIVED STATE
  // ============================================

  const currentState = loadState?.requestKey === requestKey ? loadState : null;

  const sessions = currentState?.result?.sessions ?? [];

  const pagination = currentState?.result?.pagination ?? null;

  const error = currentState?.error ?? null;

  const isLoading = currentState === null;

  // ============================================
  // REFRESH
  // ============================================

  const refresh = (): void => {
    setRefreshKey((previous) => previous + 1);
  };

  return {
    sessions,

    pagination,

    error,

    isLoading,

    refresh,
  };
}
