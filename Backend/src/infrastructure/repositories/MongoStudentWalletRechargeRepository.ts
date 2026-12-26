import { Types } from "mongoose";

import { StudentWalletRecharge } from "../../domain/entities/StudentWalletRecharge";

import {
    CreateStudentWalletRechargeInput,
    ClaimStudentWalletRechargeRecoveryInput,
    ScheduleStudentWalletRechargeRecoveryInput,
    IStudentWalletRechargeRepository,
} from "../../domain/repositories/studentWalletRepositories/IStudentWalletRechargeRepository";

import { StudentWalletRechargePolicy } from "../../domain/policies/StudentWalletRechargePolicy";

import { StudentWalletRechargeModel } from "../database/models/StudentWalletRechargeModel";

import { StudentWalletRechargePersistenceMapper } from "../mappers/StudentWalletRechargePersistenceMapper";

import { StudentWalletRechargeStatus } from "../../shared/enums/StudentWalletRechargeStatus";

import { HttpStatusCode } from "../../shared/enums/HttpStatusCode";

import { AppError } from "../../shared/errors/AppError";

export class MongoStudentWalletRechargeRepository
    implements IStudentWalletRechargeRepository {
    // ============================================
    // CREATE OR REUSE RECHARGE REQUEST
    // ============================================

    async createOrGet(
        input: CreateStudentWalletRechargeInput,
    ): Promise<StudentWalletRecharge> {
        this.validateId(input.userId);

        StudentWalletRechargePolicy.validateAmount(
            input.amount,
        );

        StudentWalletRechargePolicy.validateRequestId(
            input.requestId,
        );

        if (input.currency !== "INR") {
            throw new AppError(
                "Unsupported recharge currency",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        const userId = input.userId.toLowerCase();

        const requestId = input.requestId.toLowerCase();

        const existingRecharge =
            await this.findByUserAndRequestId(
                userId,
                requestId,
            );

        if (existingRecharge) {
            return this.validateExistingRecharge(
                existingRecharge,
                input,
            );
        }

        // ============================================
        // GENERATE RECHARGE ID AND UNIQUE RECEIPT
        // ============================================

        const rechargeId = new Types.ObjectId();

        const receipt = `sw_${rechargeId.toHexString()}`;

        const now = new Date();

        const recharge: StudentWalletRecharge = {
            rechargeId: rechargeId.toHexString(),

            userId,

            amount: input.amount,

            currency: input.currency,

            status: StudentWalletRechargeStatus.INITIATED,

            requestId,

            receipt,

            recoveryAttemptCount: 0,

            createdAt: now,

            updatedAt: now,
        };

        try {
            const document =
                await StudentWalletRechargeModel.create({
                    _id: rechargeId,

                    ...StudentWalletRechargePersistenceMapper.toPersistence(
                        recharge,
                    ),
                });

            return StudentWalletRechargePersistenceMapper.toDomain(
                document,
            );
        } catch (error: unknown) {
            // ============================================
            // HANDLE CONCURRENT RECHARGE CREATION
            // ============================================

            if (this.isDuplicateKeyError(error)) {
                const concurrentRecharge =
                    await this.findByUserAndRequestId(
                        userId,
                        requestId,
                    );

                if (concurrentRecharge) {
                    return this.validateExistingRecharge(
                        concurrentRecharge,
                        input,
                    );
                }
            }

            throw error;
        }
    }

    // ============================================
    // FIND RECHARGE BY ID
    // ============================================

    async findById(
        rechargeId: string,
    ): Promise<StudentWalletRecharge | null> {
        this.validateId(rechargeId);

        const document =
            await StudentWalletRechargeModel.findById(
                rechargeId,
            ).exec();

        return document
            ? StudentWalletRechargePersistenceMapper.toDomain(
                document,
            )
            : null;
    }

    // ============================================
    // FIND RECHARGE BY USER AND REQUEST ID
    // ============================================

    async findByUserAndRequestId(
        userId: string,
        requestId: string,
    ): Promise<StudentWalletRecharge | null> {
        this.validateId(userId);

        StudentWalletRechargePolicy.validateRequestId(
            requestId,
        );

        const document =
            await StudentWalletRechargeModel.findOne({
                userId,

                requestId: requestId.toLowerCase(),
            }).exec();

        return document
            ? StudentWalletRechargePersistenceMapper.toDomain(
                document,
            )
            : null;
    }

    // ============================================
    // FIND RECHARGE BY RAZORPAY ORDER ID
    // ============================================

    async findByRazorpayOrderId(
        razorpayOrderId: string,
    ): Promise<StudentWalletRecharge | null> {
        this.validateGatewayId(razorpayOrderId);

        const document =
            await StudentWalletRechargeModel.findOne({
                razorpayOrderId,
            }).exec();

        return document
            ? StudentWalletRechargePersistenceMapper.toDomain(
                document,
            )
            : null;
    }

    // ============================================
    // FIND RECHARGE BY RAZORPAY PAYMENT ID
    // ============================================

    async findByRazorpayPaymentId(
        razorpayPaymentId: string,
    ): Promise<StudentWalletRecharge | null> {
        this.validateGatewayId(razorpayPaymentId);

        const document =
            await StudentWalletRechargeModel.findOne({
                razorpayPaymentId,
            }).exec();

        return document
            ? StudentWalletRechargePersistenceMapper.toDomain(
                document,
            )
            : null;
    }

    // ============================================
    // CLAIM GATEWAY REQUEST
    // ============================================

    async claimGatewayRequest(
        rechargeId: string,
        startedAt: Date,
    ): Promise<StudentWalletRecharge | null> {
        this.validateId(rechargeId);

        this.validateDate(startedAt);

        const document =
            await StudentWalletRechargeModel.findOneAndUpdate(
                {
                    _id: rechargeId,

                    status: StudentWalletRechargeStatus.INITIATED,

                    gatewayRequestStartedAt: {
                        $exists: false,
                    },

                    razorpayOrderId: {
                        $exists: false,
                    },

                    razorpayPaymentId: {
                        $exists: false,
                    },

                    walletTransactionId: {
                        $exists: false,
                    },

                    creditedAt: {
                        $exists: false,
                    },
                },
                {
                    $set: {
                        gatewayRequestStartedAt: startedAt,
                    },
                },
                {
                    returnDocument: "after",

                    runValidators: true,
                },
            ).exec();

        return document
            ? StudentWalletRechargePersistenceMapper.toDomain(
                document,
            )
            : null;
    }

    // ============================================
    // RECORD SUCCESSFUL ORDER CREATION
    // ============================================

    async markOrderCreated(
        rechargeId: string,
        razorpayOrderId: string,
        orderCreatedAt: Date,
    ): Promise<StudentWalletRecharge | null> {
        this.validateId(rechargeId);

        this.validateGatewayId(razorpayOrderId);

        this.validateDate(orderCreatedAt);

        const document =
            await StudentWalletRechargeModel.findOneAndUpdate(
                {
                    _id: rechargeId,

                    status: {
                        $in: [
                            StudentWalletRechargeStatus.INITIATED,

                            StudentWalletRechargeStatus.RECONCILIATION_REQUIRED,
                        ],
                    },

                    gatewayRequestStartedAt: {
                        $type: "date",
                    },

                    razorpayOrderId: {
                        $exists: false,
                    },

                    razorpayPaymentId: {
                        $exists: false,
                    },

                    walletTransactionId: {
                        $exists: false,
                    },

                    creditedAt: {
                        $exists: false,
                    },
                },
                {
                    $set: {
                        status:
                            StudentWalletRechargeStatus.ORDER_CREATED,

                        razorpayOrderId,

                        orderCreatedAt,
                    },

                    $unset: {
                        failureReason: 1,
                    },
                },
                {
                    returnDocument: "after",

                    runValidators: true,
                },
            ).exec();

        if (document) {
            return StudentWalletRechargePersistenceMapper.toDomain(
                document,
            );
        }

        // ============================================
        // HANDLE ALREADY RECORDED ORDER
        // ============================================

        const existingRecharge =
            await this.findById(rechargeId);

        if (
            existingRecharge &&
            existingRecharge.razorpayOrderId ===
            razorpayOrderId &&
            existingRecharge.orderCreatedAt &&
            (
                existingRecharge.status ===
                StudentWalletRechargeStatus.ORDER_CREATED ||
                existingRecharge.status ===
                StudentWalletRechargeStatus.CREDITED
            )
        ) {
            return existingRecharge;
        }

        return null;
    }

    // ============================================
    // MARK DEFINITIVELY FAILED RECHARGE
    // ============================================

    async markFailed(
        rechargeId: string,
        failureReason: string,
    ): Promise<StudentWalletRecharge | null> {
        this.validateId(rechargeId);

        const reason =
            this.normalizeFailureReason(failureReason);

        const document =
            await StudentWalletRechargeModel.findOneAndUpdate(
                {
                    _id: rechargeId,

                    status: StudentWalletRechargeStatus.INITIATED,

                    gatewayRequestStartedAt: {
                        $type: "date",
                    },

                    razorpayOrderId: {
                        $exists: false,
                    },

                    razorpayPaymentId: {
                        $exists: false,
                    },

                    walletTransactionId: {
                        $exists: false,
                    },

                    creditedAt: {
                        $exists: false,
                    },
                },
                {
                    $set: {
                        status:
                            StudentWalletRechargeStatus.FAILED,

                        failureReason: reason,
                    },
                },
                {
                    returnDocument: "after",

                    runValidators: true,
                },
            ).exec();

        return document
            ? StudentWalletRechargePersistenceMapper.toDomain(
                document,
            )
            : null;
    }

    // ============================================
    // MARK RECHARGE FOR RECONCILIATION
    // ============================================

    async markReconciliationRequired(
        rechargeId: string,
        failureReason: string,
    ): Promise<StudentWalletRecharge | null> {
        this.validateId(rechargeId);

        const reason =
            this.normalizeFailureReason(failureReason);

        const document =
            await StudentWalletRechargeModel.findOneAndUpdate(
                {
                    _id: rechargeId,

                    status: {
                        $in: [
                            StudentWalletRechargeStatus.INITIATED,

                            StudentWalletRechargeStatus.ORDER_CREATED,

                            StudentWalletRechargeStatus.RECONCILIATION_REQUIRED,
                        ],
                    },

                    gatewayRequestStartedAt: {
                        $type: "date",
                    },

                    walletTransactionId: {
                        $exists: false,
                    },

                    creditedAt: {
                        $exists: false,
                    },
                },
                {
                    $set: {
                        status:
                            StudentWalletRechargeStatus.RECONCILIATION_REQUIRED,

                        failureReason: reason,
                    },
                },
                {
                    returnDocument: "after",

                    runValidators: true,
                },
            ).exec();

        return document
            ? StudentWalletRechargePersistenceMapper.toDomain(
                document,
            )
            : null;
    }

    // ============================================
    // FIND ELIGIBLE RECHARGES FOR RECOVERY
    // ============================================

    async findRecoverableRecharges(
        staleBefore: Date,
        now: Date,
        limit: number,
    ): Promise<StudentWalletRecharge[]> {
        this.validateDate(staleBefore);

        this.validateDate(now);

        if (
            staleBefore.getTime() > now.getTime() ||
            !Number.isSafeInteger(limit) ||
            limit < 1 ||
            limit > 100
        ) {
            throw new AppError(
                "Invalid recharge recovery criteria",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        const documents =
            await StudentWalletRechargeModel.find({
                status: {
                    $in: [
                        StudentWalletRechargeStatus.INITIATED,

                        StudentWalletRechargeStatus.ORDER_CREATED,

                        StudentWalletRechargeStatus.RECONCILIATION_REQUIRED,
                    ],
                },

                gatewayRequestStartedAt: {
                    $type: "date",

                    $lte: staleBefore,
                },

                walletTransactionId: {
                    $exists: false,
                },

                creditedAt: {
                    $exists: false,
                },

                $or: [
                    {
                        recoveryRetryAfter: {
                            $exists: false,
                        },
                    },
                    {
                        recoveryRetryAfter: {
                            $type: "date",

                            $lte: now,
                        },
                    },
                ],
            })
                .sort({
                    recoveryRetryAfter: 1,

                    _id: 1,
                })
                .limit(limit)
                .exec();

        return documents.map((document) =>
            StudentWalletRechargePersistenceMapper.toDomain(
                document,
            ),
        );
    }

    // ============================================
    // ATOMICALLY CLAIM RECOVERY ATTEMPT
    // ============================================

    async claimRecoveryAttempt(
        input: ClaimStudentWalletRechargeRecoveryInput,
    ): Promise<StudentWalletRecharge | null> {
        this.validateId(input.rechargeId);

        this.validateDate(input.staleBefore);

        this.validateDate(input.now);

        this.validateDate(input.leaseUntil);

        if (
            input.staleBefore.getTime() >
            input.now.getTime() ||
            input.leaseUntil.getTime() <=
            input.now.getTime()
        ) {
            throw new AppError(
                "Invalid recharge recovery lease",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        const document =
            await StudentWalletRechargeModel.findOneAndUpdate(
                {
                    _id: input.rechargeId,

                    status: {
                        $in: [
                            StudentWalletRechargeStatus.INITIATED,

                            StudentWalletRechargeStatus.ORDER_CREATED,

                            StudentWalletRechargeStatus.RECONCILIATION_REQUIRED,
                        ],
                    },

                    gatewayRequestStartedAt: {
                        $type: "date",

                        $lte: input.staleBefore,
                    },

                    walletTransactionId: {
                        $exists: false,
                    },

                    creditedAt: {
                        $exists: false,
                    },

                    $and: [
                        {
                            $or: [
                                {
                                    recoveryRetryAfter: {
                                        $exists: false,
                                    },
                                },
                                {
                                    recoveryRetryAfter: {
                                        $type: "date",

                                        $lte: input.now,
                                    },
                                },
                            ],
                        },

                        {
                            $or: [
                                {
                                    recoveryAttemptCount: {
                                        $exists: false,
                                    },
                                },
                                {
                                    recoveryAttemptCount: {
                                        $gte: 0,

                                        $lt: Number.MAX_SAFE_INTEGER,
                                    },
                                },
                            ],
                        },
                    ],
                },
                {
                    $set: {
                        recoveryLastAttemptAt: input.now,

                        recoveryRetryAfter: input.leaseUntil,
                    },

                    $inc: {
                        recoveryAttemptCount: 1,
                    },
                },
                {
                    returnDocument: "after",

                    runValidators: true,
                },
            ).exec();

        return document
            ? StudentWalletRechargePersistenceMapper.toDomain(
                document,
            )
            : null;
    }

    // ============================================
    // SCHEDULE NEXT RECOVERY ATTEMPT
    // ============================================

    async scheduleNextRecoveryAttempt(
        input: ScheduleStudentWalletRechargeRecoveryInput,
    ): Promise<boolean> {
        this.validateId(input.rechargeId);

        this.validateDate(input.retryAfter);

        if (
            !Number.isSafeInteger(
                input.recoveryAttemptCount,
            ) ||
            input.recoveryAttemptCount < 1
        ) {
            throw new AppError(
                "Invalid recharge recovery attempt count",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        const result =
            await StudentWalletRechargeModel.updateOne(
                {
                    _id: input.rechargeId,

                    status: {
                        $in: [
                            StudentWalletRechargeStatus.INITIATED,

                            StudentWalletRechargeStatus.ORDER_CREATED,

                            StudentWalletRechargeStatus.RECONCILIATION_REQUIRED,
                        ],
                    },

                    recoveryAttemptCount:
                        input.recoveryAttemptCount,

                    walletTransactionId: {
                        $exists: false,
                    },

                    creditedAt: {
                        $exists: false,
                    },
                },
                {
                    $set: {
                        recoveryRetryAfter: input.retryAfter,
                    },
                },
                {
                    runValidators: true,
                },
            ).exec();

        return result.matchedCount === 1;
    }

    // ============================================
    // VALIDATE EXISTING RECHARGE REQUEST
    // ============================================

    private validateExistingRecharge(
        recharge: StudentWalletRecharge,
        input: CreateStudentWalletRechargeInput,
    ): StudentWalletRecharge {
        if (
            recharge.userId.toLowerCase() !==
            input.userId.toLowerCase() ||
            recharge.requestId.toLowerCase() !==
            input.requestId.toLowerCase() ||
            recharge.amount !== input.amount ||
            recharge.currency !== input.currency
        ) {
            throw new AppError(
                "Recharge request ID was already used with different details",
                HttpStatusCode.CONFLICT,
            );
        }

        return recharge;
    }

    // ============================================
    // VALIDATE MONGODB OBJECT ID
    // ============================================

    private validateId(id: string): void {
        if (
            typeof id !== "string" ||
            !/^[a-f\d]{24}$/i.test(id)
        ) {
            throw new AppError(
                "Invalid recharge or user ID",
                HttpStatusCode.BAD_REQUEST,
            );
        }
    }

    // ============================================
    // VALIDATE PAYMENT GATEWAY ID
    // ============================================

    private validateGatewayId(id: string): void {
        if (
            typeof id !== "string" ||
            id.length === 0 ||
            id.length > 200 ||
            id.trim() !== id
        ) {
            throw new AppError(
                "Invalid payment gateway ID",
                HttpStatusCode.BAD_REQUEST,
            );
        }
    }

    // ============================================
    // VALIDATE DATE
    // ============================================

    private validateDate(value: Date): void {
        if (
            !(value instanceof Date) ||
            !Number.isFinite(value.getTime())
        ) {
            throw new AppError(
                "Invalid recharge timestamp",
                HttpStatusCode.BAD_REQUEST,
            );
        }
    }

    // ============================================
    // NORMALIZE FAILURE REASON
    // ============================================

    private normalizeFailureReason(
        failureReason: string,
    ): string {
        if (
            typeof failureReason !== "string" ||
            !failureReason.trim()
        ) {
            throw new AppError(
                "Recharge failure reason is required",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        return failureReason.trim().slice(0, 500);
    }

    // ============================================
    // IDENTIFY DUPLICATE KEY ERROR
    // ============================================

    private isDuplicateKeyError(
        error: unknown,
    ): boolean {
        return (
            typeof error === "object" &&
            error !== null &&
            "code" in error &&
            error.code === 11000
        );
    }
}