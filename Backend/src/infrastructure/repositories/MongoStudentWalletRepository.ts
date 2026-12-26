import { StudentWallet } from "../../domain/entities/StudentWallet";

import { IStudentWalletRepository } from "../../domain/repositories/studentWalletRepositories/IStudentWalletRepository";

import { StudentWalletPolicy } from "../../domain/policies/StudentWalletPolicy";

import { StudentWalletModel } from "../database/models/StudentWalletModel";

import { StudentWalletPersistenceMapper } from "../mappers/StudentWalletPersistenceMapper";

import { AppError } from "../../shared/errors/AppError";

import { HttpStatusCode } from "../../shared/enums/HttpStatusCode";

export class MongoStudentWalletRepository
    implements IStudentWalletRepository {
    // ============================================
    // CREATE STUDENT WALLET
    // ============================================

    async create(
        wallet: StudentWallet,
    ): Promise<StudentWallet> {
        this.validateId(wallet.userId);

        StudentWalletPolicy.validate(wallet);

        // A new wallet must always start with zero
        // balance and zero financial history.

        if (
            wallet.availableBalance !== 0 ||
            wallet.totalRecharged !== 0 ||
            wallet.totalRefunded !== 0 ||
            wallet.totalSpent !== 0 ||
            wallet.totalRechargeReversed !== 0
        ) {
            throw new AppError(
                "A new student wallet must have a zero balance",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        const persistenceData =
            StudentWalletPersistenceMapper.toPersistence(
                wallet,
            );

        const document =
            await StudentWalletModel.create(
                persistenceData,
            );

        return StudentWalletPersistenceMapper.toDomain(
            document,
        );
    }

    // ============================================
    // FIND WALLET BY ID
    // ============================================

    async findById(
        walletId: string,
    ): Promise<StudentWallet | null> {
        this.validateId(walletId);

        const document =
            await StudentWalletModel.findById(
                walletId,
            ).exec();

        if (!document) {
            return null;
        }

        const wallet =
            StudentWalletPersistenceMapper.toDomain(
                document,
            );

        StudentWalletPolicy.validate(wallet);

        return wallet;
    }

    // ============================================
    // FIND WALLET BY USER ID
    // ============================================

    async findByUserId(
        userId: string,
    ): Promise<StudentWallet | null> {
        this.validateId(userId);

        const document =
            await StudentWalletModel.findOne({
                userId,
            }).exec();

        if (!document) {
            return null;
        }

        const wallet =
            StudentWalletPersistenceMapper.toDomain(
                document,
            );

        StudentWalletPolicy.validate(wallet);

        return wallet;
    }

    // ============================================
    // GET OR CREATE STUDENT WALLET
    // ============================================

    async getOrCreate(
        userId: string,
    ): Promise<StudentWallet> {
        this.validateId(userId);

        const existingWallet =
            await this.findByUserId(userId);

        if (existingWallet) {
            return existingWallet;
        }

        const now = new Date();

        const wallet: StudentWallet = {
            userId,

            availableBalance: 0,

            totalRecharged: 0,

            totalRefunded: 0,

            totalSpent: 0,

            totalRechargeReversed: 0,

            currency: "INR",

            createdAt: now,

            updatedAt: now,
        };

        try {
            return await this.create(wallet);
        } catch (error: unknown) {
            // ============================================
            // HANDLE CONCURRENT WALLET CREATION
            // ============================================

            if (this.isDuplicateKeyError(error)) {
                const concurrentWallet =
                    await this.findByUserId(userId);

                if (concurrentWallet) {
                    return concurrentWallet;
                }
            }

            throw error;
        }
    }

    // ============================================
    // VALIDATE MONGODB OBJECT ID
    // ============================================

    private validateId(id: string): void {
        const objectIdPattern =
            /^[a-f\d]{24}$/i;

        if (!objectIdPattern.test(id)) {
            throw new AppError(
                "Invalid wallet or user ID",
                HttpStatusCode.BAD_REQUEST,
            );
        }
    }

    // ============================================
    // IDENTIFY DUPLICATE KEY ERRORS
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