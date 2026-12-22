import {
    GetAdminLiveSessionSettlementReviewDetailsDTO,
    AdminLiveSessionSettlementReviewDetailsResponseDTO,
} from "../../dtos/liveSessions/AdminLiveSessionSettlementReviewDetailsDTO";

export interface IGetAdminLiveSessionSettlementReviewDetailsUseCase {
    execute(
        liveSessionId: string,

        dto: GetAdminLiveSessionSettlementReviewDetailsDTO,
    ): Promise<AdminLiveSessionSettlementReviewDetailsResponseDTO>;
}