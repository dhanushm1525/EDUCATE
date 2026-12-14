import { LiveSessionStatus } from "../../../shared/enums/LiveSessionStatus";

export type ClassroomClosedStatus =
  | LiveSessionStatus.COMPLETED
  | LiveSessionStatus.CANCELLED;

export interface ILiveSessionClassroomNotifier {
  closeClassroom(
    liveSessionId: string,
    status: ClassroomClosedStatus,
  ): Promise<void>;
}