import { LiveSessionPaginationDTO } from "./LiveSessionListDTO";

export interface GetTeacherLiveSessionAttendanceDTO {
  page: number;

  limit: number;
}

export interface LiveSessionAttendanceResponseDTO {
  attendanceId: string;

  userId: string;

  participantName: string;

  firstJoinedAt: string | null;

  lastLeftAt: string | null;

  totalDurationSeconds: number;
}

export interface LiveSessionAttendanceListResponseDTO {
  liveSessionId: string;

  attendance: LiveSessionAttendanceResponseDTO[];

  pagination: LiveSessionPaginationDTO;
}
