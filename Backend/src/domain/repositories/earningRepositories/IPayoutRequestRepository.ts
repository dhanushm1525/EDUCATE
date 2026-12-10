import { PayoutRequest } from "../../entities/PayoutRequest";
import { PayoutStatus } from "../../../shared/enums/PayoutStatus";

export interface PayoutRequestQuery {
    teacherId?: string;

    status?: PayoutStatus;

    page: number;
    limit: number;
}

export interface PaginatedPayoutRequests {
    payouts: PayoutRequest[];
    total: number;
}

export interface IPayoutRequestRepository {

    findById(
        payoutId: string,
    ): Promise<PayoutRequest | null>;

    findAll(
        query: PayoutRequestQuery,
    ): Promise<PaginatedPayoutRequests>;
}