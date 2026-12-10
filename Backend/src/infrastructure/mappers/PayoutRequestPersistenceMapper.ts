import { PayoutRequest } from "../../domain/entities/PayoutRequest";

import { PayoutRequestDocument } from "../database/models/PayoutRequestModel";

export class PayoutRequestPersistenceMapper {

    static toDomain(
        document: PayoutRequestDocument,
    ): PayoutRequest {
        return {
            payoutId: document._id.toString(),

            teacherId: document.teacherId.toString(),
            walletId: document.walletId.toString(),

            amount: document.amount,
            currency: document.currency,

            status: document.status,

            settlementReference:
                document.settlementReference,

            rejectionReason:
                document.rejectionReason,

            reviewedBy:
                document.reviewedBy?.toString(),

            reviewedAt: document.reviewedAt,

            settledBy:
                document.settledBy?.toString(),

            settledAt: document.settledAt,

            createdAt: document.createdAt,
            updatedAt: document.updatedAt,
        };
    }

    static toPersistence(payout: PayoutRequest) {
        return {
            teacherId: payout.teacherId,
            walletId: payout.walletId,

            amount: payout.amount,
            currency: payout.currency,

            status: payout.status,

            settlementReference:
                payout.settlementReference,

            rejectionReason:
                payout.rejectionReason,

            reviewedBy: payout.reviewedBy,
            reviewedAt: payout.reviewedAt,

            settledBy: payout.settledBy,
            settledAt: payout.settledAt,
        };
    }
}