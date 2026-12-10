import { Types, QueryFilter } from "mongoose";

import {
    CouponRedemption,
} from "../../domain/entities/CouponRedemption";

import {
    ICouponRedemptionRepository,
    CouponRedemptionSearchCriteria,
    CouponRedemptionPagination,
    CouponUserUsage,
} from "../../domain/repositories/couponRepositories/ICouponRedemptionRepository";

import {
    CouponRedemptionModel,
    CouponRedemptionDocument,
} from "../database/models/CouponRedemptionModel";

import {
    CouponRedemptionPersistenceMapper,
} from "../mappers/CouponRedemptionPersistenceMapper";

import {
    CouponRedemptionStatus,
} from "../../shared/enums/CouponRedemptionStatus";

import { BaseRepository } from "./BaseRepository";

interface CouponUsageAggregationResult {
    _id: Types.ObjectId;
    usageCount: number;
}

export class MongoCouponRedemptionRepository
    extends BaseRepository<CouponRedemptionDocument>
    implements ICouponRedemptionRepository {
    constructor() {
        super(CouponRedemptionModel);
    }

    async findById(
        redemptionId: string,
    ): Promise<CouponRedemption | null> {
        const document =
            await this.findByIdDocument(redemptionId);

        return document
            ? CouponRedemptionPersistenceMapper.toDomain(document)
            : null;
    }

    async findByPaymentId(
        paymentId: string,
    ): Promise<CouponRedemption | null> {
        const document = await this.findOneDocument({
            paymentId: new Types.ObjectId(paymentId),
        });

        return document
            ? CouponRedemptionPersistenceMapper.toDomain(document)
            : null;
    }

    async countActiveUsageByUser(
        couponId: string,
        userId: string,
    ): Promise<number> {
        return CouponRedemptionModel.countDocuments({
            couponId: new Types.ObjectId(couponId),

            userId: new Types.ObjectId(userId),

            status: {
                $in: [
                    CouponRedemptionStatus.RESERVED,
                    CouponRedemptionStatus.REDEEMED,
                ],
            },
        }).exec();
    }

    async countActiveUsageByUserForCoupons(
        couponIds: string[],
        userId: string,
    ): Promise<CouponUserUsage[]> {
        if (couponIds.length === 0) {
            return [];
        }

        const couponObjectIds = couponIds.map(
            (couponId) => new Types.ObjectId(couponId),
        );

        const results =
            await CouponRedemptionModel.aggregate<
                CouponUsageAggregationResult
            >([
                {
                    $match: {
                        couponId: {
                            $in: couponObjectIds,
                        },

                        userId: new Types.ObjectId(userId),

                        status: {
                            $in: [
                                CouponRedemptionStatus.RESERVED,
                                CouponRedemptionStatus.REDEEMED,
                            ],
                        },
                    },
                },
                {
                    $group: {
                        _id: "$couponId",

                        usageCount: {
                            $sum: 1,
                        },
                    },
                },
            ]).exec();

        return results.map((result) => ({
            couponId: result._id.toString(),
            usageCount: result.usageCount,
        }));
    }

    async findAll(
        criteria: CouponRedemptionSearchCriteria,
    ): Promise<CouponRedemptionPagination> {
        const filter: QueryFilter<CouponRedemptionDocument> = {
            couponId: new Types.ObjectId(criteria.couponId),
        };

        if (criteria.userId !== undefined) {
            filter.userId = new Types.ObjectId(criteria.userId);
        }

        if (criteria.status !== undefined) {
            filter.status = criteria.status;
        }

        const skip = (criteria.page - 1) * criteria.limit;

        const [documents, total] = await Promise.all([
            CouponRedemptionModel.find(filter)
                .sort({
                    createdAt: -1,
                    _id: -1,
                })
                .skip(skip)
                .limit(criteria.limit)
                .exec(),

            CouponRedemptionModel.countDocuments(filter).exec(),
        ]);

        return {
            redemptions: documents.map((document) =>
                CouponRedemptionPersistenceMapper.toDomain(document),
            ),
            total,
        };
    }

    async findExpiredReservations(
        now: Date,
        limit: number,
    ): Promise<CouponRedemption[]> {
        const documents = await CouponRedemptionModel.find({
            status: CouponRedemptionStatus.RESERVED,

            expiresAt: {
                $lte: now,
            },
        })
            .sort({
                expiresAt: 1,
                _id: 1,
            })
            .limit(limit)
            .exec();

        return documents.map((document) =>
            CouponRedemptionPersistenceMapper.toDomain(document),
        );
    }
}