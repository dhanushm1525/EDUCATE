import {
    IStudentWalletTransactionRepository,
    StudentWalletTransactionCriteria,
    StudentWalletTransactionResult,
} from "../../domain/repositories/studentWalletRepositories/IStudentWalletTransactionRepository";

import { StudentWalletTransaction } from "../../domain/entities/StudentWalletTransaction";

import { StudentWalletTransactionType } from "../../shared/enums/StudentWalletTransactionType";

import { StudentWalletTransactionModel } from "../database/models/StudentWalletTransactionModel";

import { StudentWalletTransactionPersistenceMapper } from "../mappers/StudentWalletTransactionPersistenceMapper";

import { AppError } from "../../shared/errors/AppError";

import { HttpStatusCode } from "../../shared/enums/HttpStatusCode";

export class MongoStudentWalletTransactionRepository
    implements IStudentWalletTransactionRepository {
    private static readonly MAX_PAGE_SIZE = 100;

    // ============================================
    // FIND TRANSACTION BY ID
    // ============================================

    async findById(
        transactionId: string,
    ): Promise<StudentWalletTransaction | null> {
        this.validateId(transactionId);

        const document =
            await StudentWalletTransactionModel.findById(
                transactionId,
            ).exec();

        return document
            ? StudentWalletTransactionPersistenceMapper.toDomain(
                document,
            )
            : null;
    }

    // ============================================
    // FIND TRANSACTION BY IDEMPOTENCY KEY
    // ============================================

    async findByIdempotencyKey(
        idempotencyKey: string,
    ): Promise<StudentWalletTransaction | null> {
        this.validateReference(idempotencyKey);

        const document =
            await StudentWalletTransactionModel.findOne({
                idempotencyKey: idempotencyKey.trim(),
            }).exec();

        return document
            ? StudentWalletTransactionPersistenceMapper.toDomain(
                document,
            )
            : null;
    }

    // ============================================
    // GET USER TRANSACTION HISTORY
    // ============================================

    async findByUserId(
        criteria: StudentWalletTransactionCriteria,
    ): Promise<StudentWalletTransactionResult> {
        this.validateId(criteria.userId);

        this.validatePagination(
            criteria.page,
            criteria.limit,
        );

        this.validateDateRange(
            criteria.fromDate,
            criteria.toDate,
        );

        // ============================================
        // BUILD QUERY FILTER
        // ============================================

        const filter: {
            userId: string;

            type?: StudentWalletTransactionType;

            createdAt?: {
                $gte?: Date;
                $lte?: Date;
            };
        } = {
            userId: criteria.userId,
        };

        if (criteria.type !== undefined) {
            this.validateType(criteria.type);

            filter.type = criteria.type;
        }

        // ============================================
        // APPLY DATE FILTERS
        // ============================================

        if (criteria.fromDate || criteria.toDate) {
            filter.createdAt = {};

            if (criteria.fromDate) {
                filter.createdAt.$gte =
                    criteria.fromDate;
            }

            if (criteria.toDate) {
                filter.createdAt.$lte =
                    criteria.toDate;
            }
        }

        // ============================================
        // CALCULATE PAGINATION
        // ============================================

        const skip =
            (criteria.page - 1) * criteria.limit;

        // ============================================
        // FETCH TRANSACTIONS AND TOTAL COUNT
        // ============================================

        const [documents, total] =
            await Promise.all([
                StudentWalletTransactionModel.find(filter)
                    .sort({
                        createdAt: -1,

                        _id: -1,
                    })
                    .skip(skip)
                    .limit(criteria.limit)
                    .exec(),

                StudentWalletTransactionModel.countDocuments(
                    filter,
                ).exec(),
            ]);

        // ============================================
        // RETURN PAGINATED RESPONSE
        // ============================================

        return {
            transactions: documents.map(
                StudentWalletTransactionPersistenceMapper.toDomain,
            ),

            total,

            page: criteria.page,

            limit: criteria.limit,

            totalPages: Math.ceil(
                total / criteria.limit,
            ),
        };
    }

    // ============================================
    // FIND TRANSACTIONS BY REFERENCE
    // ============================================

    async findByReference(
        referenceId: string,
        type: StudentWalletTransactionType,
    ): Promise<StudentWalletTransaction[]> {
        this.validateReference(referenceId);

        this.validateType(type);

        const documents =
            await StudentWalletTransactionModel.find({
                referenceId: referenceId.trim(),

                type,
            })
                .sort({
                    createdAt: -1,

                    _id: -1,
                })
                .exec();

        return documents.map(
            StudentWalletTransactionPersistenceMapper.toDomain,
        );
    }

    // ============================================
    // VALIDATE OBJECT ID
    // ============================================

    private validateId(id: string): void {
        const objectIdPattern =
            /^[a-f\d]{24}$/i;

        if (!objectIdPattern.test(id)) {
            throw new AppError(
                "Invalid transaction or user ID",
                HttpStatusCode.BAD_REQUEST,
            );
        }
    }

    // ============================================
    // VALIDATE TRANSACTION REFERENCE
    // ============================================

    private validateReference(
        reference: string,
    ): void {
        if (
            typeof reference !== "string" ||
            reference.trim().length === 0 ||
            reference.trim().length > 200
        ) {
            throw new AppError(
                "Invalid wallet transaction reference",
                HttpStatusCode.BAD_REQUEST,
            );
        }
    }

    // ============================================
    // VALIDATE TRANSACTION TYPE
    // ============================================

    private validateType(
        type: StudentWalletTransactionType,
    ): void {
        if (
            !Object.values(
                StudentWalletTransactionType,
            ).includes(type)
        ) {
            throw new AppError(
                "Invalid student wallet transaction type",
                HttpStatusCode.BAD_REQUEST,
            );
        }
    }

    // ============================================
    // VALIDATE PAGINATION
    // ============================================

    private validatePagination(
        page: number,
        limit: number,
    ): void {
        if (
            !Number.isSafeInteger(page) ||
            page < 1 ||
            !Number.isSafeInteger(limit) ||
            limit < 1 ||
            limit >
            MongoStudentWalletTransactionRepository.MAX_PAGE_SIZE ||
            !Number.isSafeInteger((page - 1) * limit)
        ) {
            throw new AppError(
                "Invalid transaction pagination parameters",
                HttpStatusCode.BAD_REQUEST,
            );
        }
    }

    // ============================================
    // VALIDATE DATE RANGE
    // ============================================

    private validateDateRange(
        fromDate?: Date,
        toDate?: Date,
    ): void {
        if (
            fromDate !== undefined &&
            (
                !(fromDate instanceof Date) ||
                !Number.isFinite(fromDate.getTime())
            )
        ) {
            throw new AppError(
                "Invalid transaction start date",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        if (
            toDate !== undefined &&
            (
                !(toDate instanceof Date) ||
                !Number.isFinite(toDate.getTime())
            )
        ) {
            throw new AppError(
                "Invalid transaction end date",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        if (
            fromDate &&
            toDate &&
            fromDate.getTime() > toDate.getTime()
        ) {
            throw new AppError(
                "Transaction start date cannot be after end date",
                HttpStatusCode.BAD_REQUEST,
            );
        }
    }
}