import {
    GetMyLiveSessionBookingsDTO,
    MyLiveSessionBookingsResponseDTO,
} from "../../dtos/liveSessions/GetMyLiveSessionBookingsDTO";

export interface IGetMyLiveSessionBookingsUseCase {

    execute(
        userId: string,
        dto: GetMyLiveSessionBookingsDTO,
    ): Promise<MyLiveSessionBookingsResponseDTO>;
}