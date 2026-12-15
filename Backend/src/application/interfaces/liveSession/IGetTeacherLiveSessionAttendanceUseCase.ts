import {
  GetTeacherLiveSessionAttendanceDTO,
  LiveSessionAttendanceListResponseDTO,
} from "../../dtos/liveSessions/LiveSessionAttendanceDTO";

export interface IGetTeacherLiveSessionAttendanceUseCase {
  execute(
    liveSessionId: string,
    teacherId: string,
    dto: GetTeacherLiveSessionAttendanceDTO,
  ): Promise<LiveSessionAttendanceListResponseDTO>;
}
