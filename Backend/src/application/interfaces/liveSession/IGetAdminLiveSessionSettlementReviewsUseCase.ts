import {
  GetAdminLiveSessionSettlementReviewsDTO,
  AdminLiveSessionSettlementReviewListResponseDTO,
} from "../../dtos/liveSessions/AdminLiveSessionSettlementReviewDTO";

export interface IGetAdminLiveSessionSettlementReviewsUseCase {
  execute(
    dto: GetAdminLiveSessionSettlementReviewsDTO,
  ): Promise<AdminLiveSessionSettlementReviewListResponseDTO>;
}
