import { RefundStatus } from "../../../shared/enums/RefundStatus";

export interface RefundResponseDTO {
  refundId: string;

  paymentId: string;

  amount: number;

  currency: "INR";

  reason: string;

  status: RefundStatus;

  requestedAt: string;

  processedAt: string | null;

  updatedAt: string;
}

export interface GetMyRefundsQueryDTO {
  page: number;

  limit: number;

  status?: RefundStatus;
}

export interface MyRefundsResponseDTO {
  refunds: RefundResponseDTO[];

  pagination: {
    page: number;

    limit: number;

    total: number;

    totalPages: number;
  };
}
