import {
    ApproveAdminLiveSessionSettlementDTO,
    AdminLiveSessionSettlementApprovalResponseDTO,
} from "../../dtos/liveSessions/AdminLiveSessionSettlementApprovalDTO";

export interface IApproveAdminLiveSessionSettlementUseCase {
    execute(
        liveSessionId: string,

        adminId: string,

        dto: ApproveAdminLiveSessionSettlementDTO,
    ): Promise<AdminLiveSessionSettlementApprovalResponseDTO>;
}