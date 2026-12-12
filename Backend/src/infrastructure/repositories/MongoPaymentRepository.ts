import { Types } from "mongoose";

import {
    Payment,
    PaymentStatus,
} from "../../domain/entities/Payment";

import { IPaymentRepository } from "../../domain/repositories/paymentRepositories/IPaymentRepository";

import { RevenueSourceType } from "../../shared/enums/RevenueSourceType";

import { BaseRepository } from "./BaseRepository";

import {
    PaymentDocument,
    PaymentModel,
} from "../database/models/PaymentModel";

import { PaymentPersistenceMapper } from "../mappers/PaymentPersistenceMapper";

export class MongoPaymentRepository
    extends BaseRepository<PaymentDocument>
    implements IPaymentRepository {

    constructor() {
        super(PaymentModel);
    }

    // ============================================
    // CREATE PAYMENT
    // ============================================

    async create(
        payment: Payment,
    ): Promise<Payment> {
        const documentData =
            PaymentPersistenceMapper.toPersistence(
                payment,
            );

        const document =
            await this.createDocument(
                documentData,
            );

        return PaymentPersistenceMapper.toDomain(
            document,
        );
    }

    // ============================================
    // FIND PAYMENT BY ID
    // ============================================

    async findById(
        paymentId: string,
    ): Promise<Payment | null> {
        const document =
            await this.findByIdDocument(
                paymentId,
            );

        if (!document) {
            return null;
        }

        return PaymentPersistenceMapper.toDomain(
            document,
        );
    }

    // ============================================
    // FIND PAYMENT BY RAZORPAY ORDER ID
    // ============================================

    async findByRazorpayOrderId(
        orderId: string,
    ): Promise<Payment | null> {
        const document =
            await this.findOneDocument({
                razorpayOrderId: orderId,
            });

        if (!document) {
            return null;
        }

        return PaymentPersistenceMapper.toDomain(
            document,
        );
    }

    // ============================================
    // FIND PAYMENT BY RAZORPAY PAYMENT ID
    // ============================================

    async findByRazorpayPaymentId(
        paymentId: string,
    ): Promise<Payment | null> {
        const document =
            await this.findOneDocument({
                razorpayPaymentId: paymentId,
            });

        if (!document) {
            return null;
        }

        return PaymentPersistenceMapper.toDomain(
            document,
        );
    }

    // ============================================
    // FIND LIVE SESSION RESERVATION PAYMENT
    // ============================================

    async findByReservationAttemptId(
        reservationAttemptId: string,
    ): Promise<Payment | null> {
        const document =
            await this.findOneDocument({
                sourceType:
                    RevenueSourceType.LIVE_CLASS,

                reservationAttemptId:
                    reservationAttemptId.toLowerCase(),
            });

        if (!document) {
            return null;
        }

        return PaymentPersistenceMapper.toDomain(
            document,
        );
    }

    // ============================================
    // FIND USER PAYMENT HISTORY
    // ============================================

    async findByUserId(
        userId: string,
    ): Promise<Payment[]> {
        const documents =
            await this.findManyDocuments({
                userId:
                    new Types.ObjectId(userId),
            });

        return documents.map((document) =>
            PaymentPersistenceMapper.toDomain(
                document,
            ),
        );
    }

    // ============================================
    // UPDATE PAYMENT
    // ============================================

    async update(
        paymentId: string,
        payment: Partial<Payment>,
    ): Promise<Payment | null> {
        const updateData =
            PaymentPersistenceMapper.toPersistenceUpdate(
                payment,
            );

        const document =
            await this.updateByIdDocument(
                paymentId,
                updateData,
            );

        if (!document) {
            return null;
        }

        return PaymentPersistenceMapper.toDomain(
            document,
        );
    }

    // ============================================
    // CONDITIONAL PAYMENT STATUS UPDATE
    // ============================================

    async updateIfStatusMatches(
        paymentId: string,
        expectedStatus: PaymentStatus,
        payment: Partial<Payment>,
    ): Promise<Payment | null> {
        const updateData =
            PaymentPersistenceMapper.toPersistenceUpdate(
                payment,
            );

        const document =
            await this.findOneAndUpdateDocument(
                {
                    _id:
                        new Types.ObjectId(paymentId),

                    status:
                        expectedStatus,
                },
                updateData,
            );

        if (!document) {
            return null;
        }

        return PaymentPersistenceMapper.toDomain(
            document,
        );
    }
}