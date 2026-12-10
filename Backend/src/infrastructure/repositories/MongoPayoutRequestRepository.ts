import {
    IPayoutRequestRepository,
    PayoutRequestQuery,
    PaginatedPayoutRequests,
} from "../../domain/repositories/earningRepositories/IPayoutRequestRepository";

import { PayoutRequest } from "../../domain/entities/PayoutRequest";

import { PayoutStatus } from "../../shared/enums/PayoutStatus";

import { PayoutRequestModel } from "../database/models/PayoutRequestModel";

import { PayoutRequestPersistenceMapper } from "../mappers/PayoutRequestPersistenceMapper";

export class MongoPayoutRequestRepository
    implements IPayoutRequestRepository {

    async findById(
        payoutId: string,
    ): Promise<PayoutRequest | null> {

        const document =
            await PayoutRequestModel.findById(
                payoutId,
            );

        return document
            ? PayoutRequestPersistenceMapper.toDomain(
                document,
            )
            : null;
    }

    async findAll(
        query: PayoutRequestQuery,
    ): Promise<PaginatedPayoutRequests> {

        const filter: {
            teacherId?: string;
            status?: PayoutStatus;
        } = {};

        if (query.teacherId) {
            filter.teacherId = query.teacherId;
        }

        if (query.status) {
            filter.status = query.status;
        }

        const skip =
            (query.page - 1) * query.limit;

        const [documents, total] = await Promise.all([
            PayoutRequestModel.find(filter)
                .sort({
                    createdAt: -1,
                    _id: -1,
                })
                .skip(skip)
                .limit(query.limit),

            PayoutRequestModel.countDocuments(
                filter,
            ),
        ]);

        return {
            payouts: documents.map(
                PayoutRequestPersistenceMapper.toDomain,
            ),

            total,
        };
    }
}