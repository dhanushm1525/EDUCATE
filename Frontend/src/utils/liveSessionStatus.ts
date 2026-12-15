import type { LiveSession } from "../types/liveSession";

// ============================================
// EDIT ELIGIBILITY
// ============================================

export function canEditLiveSession(
  session: LiveSession,
): boolean {
  if (session.status === "draft") {
    return true;
  }

  return (
    session.status === "scheduled" &&
    session.reservedSeats === 0 &&
    session.confirmedSeats === 0
  );
}

// ============================================
// PUBLISH ELIGIBILITY
// ============================================

export function canPublishLiveSession(
  session: LiveSession,
): boolean {
  return session.status === "draft";
}

// ============================================
// CANCELLATION ELIGIBILITY
// ============================================

export function canCancelLiveSession(
  session: LiveSession,
): boolean {
  return (
    session.status === "draft" ||
    session.status === "scheduled" ||
    session.status === "live"
  );
}

// ============================================
// START ELIGIBILITY
// ============================================

export function canStartLiveSession(
  session: LiveSession,
): boolean {
  return session.status === "scheduled";
}

// ============================================
// END ELIGIBILITY
// ============================================

export function canEndLiveSession(
  session: LiveSession,
): boolean {
  return session.status === "live";
}