import { ICreatePayoutRequestUseCase } from "../../interfaces/finance/ICreatePayoutRequestUseCase";

import { IReservePayoutTransaction } from "../../interfaces/services/IReservePayoutTransaction";

import { CreatePayoutRequestInput } from "../../dtos/finance/PayoutTransactionInputDTO";

import { PayoutOperationResponseDTO } from "../../dtos/finance/PayoutOperationResponseDTO";

import { FinanceResponseMapper } from "../../mappers/FinanceResponseMapper";

import { PayoutPolicy } from "../../../domain/policies/PayoutPolicy";

export class CreatePayoutRequestUseCase
    implements ICreatePayoutRequestUseCase {

    constructor(
        private readonly _reservePayoutTransaction:
            IReservePayoutTransaction,
    ) { }

    async execute(
        teacherId: string,
        input: CreatePayoutRequestInput,
    ): Promise<PayoutOperationResponseDTO> {

        // ============================================
        // VALIDATE PAYOUT INPUT
        // ============================================

        PayoutPolicy.validateAmount(
            input.amount,
        );

        PayoutPolicy.validateRequestId(
            input.requestId,
        );

        // ============================================
        // RESERVE WITHDRAWAL AMOUNT
        // ============================================

        const result =
            await this._reservePayoutTransaction.execute({
                teacherId,

                amount: input.amount,

                requestId: input.requestId,
            });

        // ============================================
        // MAP RESPONSE
        // ============================================

        return {
            payout:
                FinanceResponseMapper.toPayoutDTO(
                    result.payout,
                ),

            wallet:
                FinanceResponseMapper.toWalletDTO(
                    result.wallet,
                ),

            alreadyCompleted:
                result.alreadyCompleted,
        };
    }
}