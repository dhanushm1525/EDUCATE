import { LiveSessionStatus } from "../../../shared/enums/LiveSessionStatus";

import { LiveSessionBookingResponseDTO } from "./LiveSessionBookingResponseDTO";

export interface BookedLiveSessionSummaryDTO {
  liveSessionId: string;

  teacherId: string;

  teacherName: string | null;

  title: string;

  language: string;

  scheduledStartAt: string;

  scheduledEndAt: string;

  durationMinutes: number;

  status: LiveSessionStatus;
}

export interface MyLiveSessionBookingResponseDTO
  extends LiveSessionBookingResponseDTO {
  hasCheckoutIntent: boolean;

  session: BookedLiveSessionSummaryDTO | null;
}