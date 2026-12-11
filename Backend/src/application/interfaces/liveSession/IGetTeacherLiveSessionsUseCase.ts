import {
    GetTeacherLiveSessionsDTO,
    LiveSessionListResponseDTO,
} from "../../dtos/liveSessions/LiveSessionListDTO";

export interface IGetTeacherLiveSessionsUseCase {
    execute(
        teacherId: string,
        dto: GetTeacherLiveSessionsDTO,
    ): Promise<LiveSessionListResponseDTO>;
}