import { LiveSessionStatus } from "../../../shared/enums/LiveSessionStatus";

export type LiveSessionClassroomRole =
  | "host"
  | "participant";

export interface LiveSessionClassroomAccessDTO {
  liveSessionId: string;

  roomId: string;

  title: string;

  userId: string;

  teacherId: string;

  displayName: string;

  classroomRole: LiveSessionClassroomRole;

  bookingId: string | null;

  status: LiveSessionStatus.LIVE;

  startedAt: string;
}