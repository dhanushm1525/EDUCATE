import { IGetStudentWalletUseCase } from "../../interfaces/studentWallet/IGetStudentWalletUseCase";

import { IStudentWalletRepository } from "../../../domain/repositories/studentWalletRepositories/IStudentWalletRepository";

import { StudentWalletResponseDTO } from "../../dtos/studentWallet/StudentWalletResponseDTO";

import { StudentWalletResponseMapper } from "../../mappers/StudentWalletResponseMapper";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class GetStudentWalletUseCase
    implements IGetStudentWalletUseCase {
    constructor(
        private readonly _studentWalletRepository:
            IStudentWalletRepository,
    ) { }

    // ============================================
    // EXECUTE GET STUDENT WALLET
    // ============================================

    async execute(
        userId: string,
    ): Promise<StudentWalletResponseDTO> {
        // ============================================
        // VALIDATE USER ID
        // ============================================

        const objectIdPattern =
            /^[a-f\d]{24}$/i;

        if (!objectIdPattern.test(userId)) {
            throw new AppError(
                "Invalid user ID",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        // ============================================
        // GET OR CREATE STUDENT WALLET
        // ============================================

        const wallet =
            await this._studentWalletRepository.getOrCreate(
                userId,
            );

        // ============================================
        // MAP WALLET RESPONSE
        // ============================================

        return StudentWalletResponseMapper.toWalletDTO(
            wallet,
        );
    }
}