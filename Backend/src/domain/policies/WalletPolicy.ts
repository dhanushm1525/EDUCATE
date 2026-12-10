import { Wallet } from "../entities/Wallet";

export type WalletBalances = Pick<
    Wallet,
    | "availableBalance"
    | "pendingBalance"
    | "reservedBalance"
    | "totalEarned"
    | "totalReversed"
    | "totalWithdrawn"
    | "currency"
>;

export class WalletPolicy {

    static validate(
        wallet: WalletBalances,
    ): void {

        const values = [
            wallet.availableBalance,
            wallet.pendingBalance,
            wallet.reservedBalance,
            wallet.totalEarned,
            wallet.totalReversed,
            wallet.totalWithdrawn,
        ];

        if (
            wallet.currency !== "INR" ||

            values.some(
                (value) =>
                    !Number.isSafeInteger(value) ||
                    value < 0,
            )
        ) {
            throw new Error(
                "Invalid wallet financial state",
            );
        }

        const currentBalance =
            wallet.availableBalance +
            wallet.pendingBalance +
            wallet.reservedBalance;

        const expectedBalance =
            wallet.totalEarned -
            wallet.totalReversed -
            wallet.totalWithdrawn;

        if (
            !Number.isSafeInteger(currentBalance) ||

            !Number.isSafeInteger(expectedBalance) ||

            currentBalance !== expectedBalance
        ) {
            throw new Error(
                "Wallet balance invariant violated",
            );
        }
    }
}