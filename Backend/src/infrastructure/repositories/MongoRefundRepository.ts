import { Refund } from "../../domain/entities/Refund";

import {
    IRefundRepository,
    RefundListQuery,
    RefundListResult,
} from "../../domain/repositories/refundRepositories/IRefundRepository";

import { RefundStatus } from "../../shared/enums/RefundStatus";

import { RefundModel } from "../database/models/RefundModel";

import { RefundPersistenceMapper } from "../mappers/RefundPersistenceMapper";

interface RefundFilter {
    status?: RefundStatus;

    userId?: string;

    paymentId?: string;
}

export class MongoRefundRepository
    implements IRefundRepository {

    async findById(
        refundId: string,
    ): Promise<Refund | null> {
        const document =
            await RefundModel.findById(
                refundId,
            );

        return document
            ? RefundPersistenceMapper
                .toDomain(document)
            : null;
    }

    async findByRequestId(
        requestId: string,
    ): Promise<Refund | null> {
        const document =
            await RefundModel.findOne({
                requestId,
            });

        return document
            ? RefundPersistenceMapper
                .toDomain(document)
            : null;
    }

    async findByRazorpayRefundId(
        razorpayRefundId: string,
    ): Promise<Refund | null> {
        const document =
            await RefundModel.findOne({
                razorpayRefundId,
            });

        return document
            ? RefundPersistenceMapper
                .toDomain(document)
            : null;
    }

    async findByPaymentId(
        paymentId: string,
    ): Promise<Refund[]> {
        const documents =
            await RefundModel.find({
                paymentId,
            })
                .sort({
                    createdAt: -1,
                    _id: -1,
                });

        return documents.map(
            (document) =>
                RefundPersistenceMapper
                    .toDomain(document),
        );
    }

    async findAll(
        query: RefundListQuery,
    ): Promise<RefundListResult> {
        const filter: RefundFilter = {};

        if (query.status) {
            filter.status = query.status;
        }

        if (query.userId) {
            filter.userId = query.userId;
        }

        if (query.paymentId) {
            filter.paymentId = query.paymentId;
        }

        const skip =
            (query.page - 1) * query.limit;

        const [documents, total] =
            await Promise.all([
                RefundModel.find(filter)
                    .sort({
                        createdAt: -1,
                        _id: -1,
                    })
                    .skip(skip)
                    .limit(query.limit),

                RefundModel.countDocuments(
                    filter,
                ),
            ]);

        return {
            refunds: documents.map(
                (document) =>
                    RefundPersistenceMapper
                        .toDomain(document),
            ),

            total,
        };
    }

    async findPendingReconciliation(
        limit: number,
    ): Promise<Refund[]> {
        const documents =
            await RefundModel.find({
                status: {
                    $in: [
                        RefundStatus.REQUESTED,
                        RefundStatus.PROCESSING,
                    ],
                },
            })
                .sort({
                    createdAt: 1,
                    _id: 1,
                })
                .limit(limit);

        return documents.map(
            (document) =>
                RefundPersistenceMapper
                    .toDomain(document),
        );
    }
}