import { Types, QueryFilter } from "mongoose";

import { Coupon } from "../../domain/entities/Coupon";

import {
    ICouponRepository,
    CouponSearchCriteria,
    CouponPagination,
    CouponUpdateData,
    PublicCouponSearchCriteria,
} from "../../domain/repositories/couponRepositories/ICouponRepository";

import {
    CouponModel,
    CouponDocument,
} from "../database/models/CouponModel";

import {
    CouponPersistenceMapper,
} from "../mappers/CouponPersistenceMapper";

import { CouponPolicy } from "../../domain/policies/CouponPolicy";

import { CouponVisibility } from "../../shared/enums/CouponVisibility";

import { BaseRepository } from "./BaseRepository";

import { AppError } from "../../shared/errors/AppError";
import { HttpStatusCode } from "../../shared/enums/HttpStatusCode";

export class MongoCouponRepository
    extends BaseRepository<CouponDocument>
    implements ICouponRepository {
    constructor() {
        super(CouponModel);
    }

    async create(coupon: Coupon): Promise<Coupon> {
        try {
            const document = await this.createDocument(
                CouponPersistenceMapper.toPersistence(coupon),
            );

            return CouponPersistenceMapper.toDomain(document);
        } catch (error) {
            if (
                typeof error === "object" &&
                error !== null &&
                "code" in error &&
                error.code === 11000
            ) {
                throw new AppError(
                    "Coupon code already exists",
                    HttpStatusCode.CONFLICT,
                );
            }

            throw error;
        }
    }

    async findById(
        couponId: string,
    ): Promise<Coupon | null> {
        const document = await this.findByIdDocument(couponId);

        return document
            ? CouponPersistenceMapper.toDomain(document)
            : null;
    }

    async findByCode(
        code: string,
    ): Promise<Coupon | null> {
        const normalizedCode = CouponPolicy.normalizeCode(code);

        const document = await this.findOneDocument({
            code: normalizedCode,
        });

        return document
            ? CouponPersistenceMapper.toDomain(document)
            : null;
    }

    async findAll(
        criteria: CouponSearchCriteria,
    ): Promise<CouponPagination> {
        const filter: QueryFilter<CouponDocument> = {};

        if (criteria.isActive !== undefined) {
            filter.isActive = criteria.isActive;
        }

        if (criteria.discountType !== undefined) {
            filter.discountType = criteria.discountType;
        }

        if (criteria.search?.trim()) {
            const search = criteria.search.trim();

            const escapedSearch = search.replace(
                /[.*+?^${}()|[\]\\]/g,
                "\\$&",
            );

            filter.$or = [
                {
                    code: {
                        $regex: escapedSearch,
                        $options: "i",
                    },
                },
                {
                    description: {
                        $regex: escapedSearch,
                        $options: "i",
                    },
                },
            ];
        }

        const skip = (criteria.page - 1) * criteria.limit;

        const [documents, total] = await Promise.all([
            CouponModel.find(filter)
                .sort({
                    createdAt: -1,
                    _id: -1,
                })
                .skip(skip)
                .limit(criteria.limit)
                .exec(),

            CouponModel.countDocuments(filter).exec(),
        ]);

        return {
            coupons: documents.map((document) =>
                CouponPersistenceMapper.toDomain(document),
            ),
            total,
        };
    }

    async findPublicCandidates(
        criteria: PublicCouponSearchCriteria,
    ): Promise<Coupon[]> {
        const filter: QueryFilter<CouponDocument> = {
            visibility: CouponVisibility.PUBLIC,

            isActive: true,

            startsAt: {
                $lte: criteria.now,
            },

            expiresAt: {
                $gt: criteria.now,
            },

            minPurchaseAmount: {
                $lte: criteria.purchaseAmount,
            },

            $or: [
                {
                    applicableCourseIds: {
                        $size: 0,
                    },
                },
                {
                    applicableCourseIds: new Types.ObjectId(
                        criteria.courseId,
                    ),
                },
            ],
        };

        const documents = await CouponModel.find(filter)
            .exec();

        return documents.map((document) =>
            CouponPersistenceMapper.toDomain(document),
        );
    }

    async update(
        couponId: string,
        data: CouponUpdateData,
        expectedVersion: number,
    ): Promise<Coupon | null> {
        const update =
            CouponPersistenceMapper.toPersistenceUpdate(data);

        if (Object.keys(update).length === 0) {
            throw new AppError(
                "No coupon changes provided",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        const document = await CouponModel.findOneAndUpdate(
            {
                _id: new Types.ObjectId(couponId),
                version: expectedVersion,
            },
            {
                ...update,
                $inc: {
                    version: 1,
                },
            },
            {
                new: true,
                runValidators: true,
            },
        ).exec();

        return document
            ? CouponPersistenceMapper.toDomain(document)
            : null;
    }
}