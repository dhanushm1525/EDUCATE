import { Types } from "mongoose";

import {
    ITeacherEarningRepository,
    TeacherEarningQuery,
    PaginatedTeacherEarnings,
    EarningsSummary,
} from "../../domain/repositories/earningRepositories/ITeacherEarningRepository";

import { TeacherEarning } from "../../domain/entities/TeacherEarning";

import { EarningStatus } from "../../shared/enums/EarningStatus";
import { RevenueSourceType } from "../../shared/enums/RevenueSourceType";

import { TeacherEarningModel } from "../database/models/TeacherEarningModel";

import { TeacherEarningPersistenceMapper } from "../mappers/TeacherEarningPersistenceMapper";

export class MongoTeacherEarningRepository
    implements ITeacherEarningRepository {

    async findByPaymentId(
        paymentId: string,
    ): Promise<TeacherEarning | null> {

        const document =
            await TeacherEarningModel.findOne({
                paymentId,
            });

        return document
            ? TeacherEarningPersistenceMapper.toDomain(
                document,
            )
            : null;
    }

    async findAll(
        query: TeacherEarningQuery,
    ): Promise<PaginatedTeacherEarnings> {

        const filter: {
            teacherId?: string;
            sourceType?: RevenueSourceType;
            status?: EarningStatus;
        } = {};

        if (query.teacherId) {
            filter.teacherId = query.teacherId;
        }

        if (query.sourceType) {
            filter.sourceType = query.sourceType;
        }

        if (query.status) {
            filter.status = query.status;
        }

        const skip =
            (query.page - 1) * query.limit;

        const [documents, total] = await Promise.all([
            TeacherEarningModel.find(filter)
                .sort({
                    createdAt: -1,
                    _id: -1,
                })
                .skip(skip)
                .limit(query.limit),

            TeacherEarningModel.countDocuments(
                filter,
            ),
        ]);

        return {
            earnings: documents.map(
                TeacherEarningPersistenceMapper.toDomain,
            ),

            total,
        };
    }

    async getSummary(
        teacherId?: string,
    ): Promise<EarningsSummary> {

        const filter: {
            teacherId?: Types.ObjectId;
            status: {
                $in: EarningStatus[];
            };
        } = {
            status: {
                $in: [
                    EarningStatus.PENDING,
                    EarningStatus.AVAILABLE,
                ],
            },
        };

        if (teacherId) {
            filter.teacherId =
                new Types.ObjectId(teacherId);
        }

        const [summary] =
            await TeacherEarningModel.aggregate<EarningsSummary>([
                {
                    $match: filter,
                },
                {
                    $group: {
                        _id: null,

                        grossRevenue: {
                            $sum: "$grossAmount",
                        },

                        totalCommission: {
                            $sum: "$commissionAmount",
                        },

                        totalTeacherEarnings: {
                            $sum: "$teacherAmount",
                        },

                        pendingEarnings: {
                            $sum: {
                                $cond: [
                                    {
                                        $eq: [
                                            "$status",
                                            EarningStatus.PENDING,
                                        ],
                                    },
                                    "$teacherAmount",
                                    0,
                                ],
                            },
                        },

                        availableEarnings: {
                            $sum: {
                                $cond: [
                                    {
                                        $eq: [
                                            "$status",
                                            EarningStatus.AVAILABLE,
                                        ],
                                    },
                                    "$teacherAmount",
                                    0,
                                ],
                            },
                        },

                        totalSales: {
                            $sum: 1,
                        },
                    },
                },
                {
                    $project: {
                        _id: 0,
                    },
                },
            ]);

        return summary ?? {
            grossRevenue: 0,
            totalCommission: 0,
            totalTeacherEarnings: 0,
            pendingEarnings: 0,
            availableEarnings: 0,
            totalSales: 0,
        };
    }
}