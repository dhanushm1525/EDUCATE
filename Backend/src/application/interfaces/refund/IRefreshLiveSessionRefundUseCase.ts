import { RefundResponseDTO } from "../../dtos/refund/RefundResponseDTO";

import { UserRole } from "../../../shared/enums/UserRole";

export interface RefreshLiveSessionRefundInput {
  refundId: string;

  userId: string;

  role: UserRole;
}

export interface IRefreshLiveSessionRefundUseCase {
  execute(input: RefreshLiveSessionRefundInput): Promise<RefundResponseDTO>;
}
