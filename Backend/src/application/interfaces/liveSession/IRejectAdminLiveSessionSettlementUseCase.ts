import {
  AdminLiveSessionSettlementRejectionDTO,
  AdminLiveSessionSettlementRejectionResponseDTO,
} from "../../dtos/liveSessions/AdminLiveSessionSettlementRejectionDTO";

export interface RejectAdminLiveSessionSettlementInput
  extends AdminLiveSessionSettlementRejectionDTO {
  liveSessionId: string;

  adminId: string;
}

export interface IRejectAdminLiveSessionSettlementUseCase {
  execute(
    input: RejectAdminLiveSessionSettlementInput,
  ): Promise<AdminLiveSessionSettlementRejectionResponseDTO>;
}