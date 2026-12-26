import {
    useCallback,
    useState,
} from "react";

import { useFinanceQuery } from "./useFinanceQuery";

import { studentWalletService } from "../services/studentWallet.service";

import {
    STUDENT_WALLET_DEFAULT_PAGE,
    STUDENT_WALLET_PAGE_SIZE,
} from "../constants/studentWallet";

import type {
    StudentWalletTransactionsQuery,
    StudentWalletTransactionType,
} from "../types/studentWallet";

export function useStudentWallet() {
    // ============================================
    // TRANSACTION HISTORY FILTERS
    // ============================================

    const [
        transactionsQuery,
        setTransactionsQuery,
    ] = useState<StudentWalletTransactionsQuery>({
        page: STUDENT_WALLET_DEFAULT_PAGE,

        limit: STUDENT_WALLET_PAGE_SIZE,
    });

    // ============================================
    // FETCH STUDENT WALLET
    // ============================================

    const wallet = useFinanceQuery(
        studentWalletService.getWallet,
    );

    // ============================================
    // TRANSACTION HISTORY FETCHER
    // ============================================

    const fetchTransactions = useCallback(
        (signal: AbortSignal) =>
            studentWalletService.getTransactions(
                transactionsQuery,

                signal,
            ),

        [transactionsQuery],
    );

    // ============================================
    // FETCH TRANSACTION HISTORY
    // ============================================

    const transactions = useFinanceQuery(
        fetchTransactions,
    );

    // ============================================
    // UPDATE TRANSACTION PAGE
    // ============================================

    const setTransactionsPage = (
        page: number,
    ): void => {
        if (
            !Number.isSafeInteger(page) ||
            page < 1
        ) {
            return;
        }

        setTransactionsQuery((previous) => ({
            ...previous,

            page,
        }));
    };

    // ============================================
    // UPDATE TRANSACTION TYPE FILTER
    // ============================================

    const setTransactionsType = (
        type?: StudentWalletTransactionType,
    ): void => {
        setTransactionsQuery((previous) => ({
            ...previous,

            type,

            page: STUDENT_WALLET_DEFAULT_PAGE,
        }));
    };

    // ============================================
    // UPDATE TRANSACTION DATE RANGE
    // ============================================

    const setTransactionsDateRange = (
        fromDate?: string,

        toDate?: string,
    ): void => {
        setTransactionsQuery((previous) => ({
            ...previous,

            fromDate,

            toDate,

            page: STUDENT_WALLET_DEFAULT_PAGE,
        }));
    };

    // ============================================
    // RESET TRANSACTION FILTERS
    // ============================================

    const resetTransactionsFilters = (): void => {
        setTransactionsQuery({
            page: STUDENT_WALLET_DEFAULT_PAGE,

            limit: STUDENT_WALLET_PAGE_SIZE,
        });
    };

    // ============================================
    // REFRESH WALLET AND TRANSACTION HISTORY
    // ============================================

    const refreshWallet = wallet.refresh;

    const refreshTransactions = transactions.refresh;

    const refreshAll = useCallback(() => {
        refreshWallet();

        refreshTransactions();
    }, [
        refreshWallet,

        refreshTransactions,
    ]);

    // ============================================
    // RETURN WALLET STATE AND ACTIONS
    // ============================================

    return {
        wallet,

        transactions,

        transactionsQuery,

        setTransactionsPage,

        setTransactionsType,

        setTransactionsDateRange,

        resetTransactionsFilters,

        refreshAll,
    };
}