import { IPurchaseCourseWithWalletUseCase } from "../../interfaces/payment/IPurchaseCourseWithWalletUseCase";

import {
    IWalletCourseEnrollmentTransaction,
    WalletCourseEnrollmentInput,
    WalletCourseEnrollmentResult,
} from "../../interfaces/services/IWalletCourseEnrollmentTransaction";

export class PurchaseCourseWithWalletUseCase
    implements IPurchaseCourseWithWalletUseCase {
    constructor(
        private readonly _walletCourseEnrollmentTransaction:
            IWalletCourseEnrollmentTransaction,
    ) { }

    // ============================================
    // PURCHASE COURSE WITH WALLET
    // ============================================

    async execute(
        input: WalletCourseEnrollmentInput,
    ): Promise<WalletCourseEnrollmentResult> {
        // ============================================
        // EXECUTE ATOMIC WALLET PURCHASE
        // ============================================

        return this._walletCourseEnrollmentTransaction.execute(
            input,
        );
    }
}