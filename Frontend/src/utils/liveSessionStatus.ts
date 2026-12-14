import type { LiveSession } from "../types/liveSession";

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