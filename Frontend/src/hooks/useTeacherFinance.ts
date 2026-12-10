import {
    useCallback,
    useState,
} from "react";

import { useFinanceQuery } from "./useFinanceQuery";

import { teacherFinanceService } from "../services/teacherFinance.service";

import type {
    TeacherEarningsQuery,
    WalletTransactionsQuery,
    PayoutRequestsQuery,
    RevenueSourceType,
    EarningStatus,
    WalletTransactionType,
    PayoutStatus,
} from "../types/finance";

export type TeacherFinanceTab =
    | "overview"
    | "earnings"
    | "wallet"
    | "payouts";

export function useTeacherFinance() {

    // ============================================
    // ACTIVE TAB
    // ============================================

    const [activeTab, setActiveTab] =
        useState<TeacherFinanceTab>(
            "overview",
        );

    // ============================================
    // EARNINGS FILTERS
    // ============================================

    const [earningsQuery, setEarningsQuery] =
        useState<TeacherEarningsQuery>({
            page: 1,
            limit: 10,
        });

    // ============================================
    // WALLET TRANSACTION FILTERS
    // ============================================

    const [transactionsQuery, setTransactionsQuery] =
        useState<WalletTransactionsQuery>({
            page: 1,
            limit: 10,
        });

    // ============================================
    // PAYOUT FILTERS
    // ============================================

    const [payoutsQuery, setPayoutsQuery] =
        useState<PayoutRequestsQuery>({
            page: 1,
            limit: 10,
        });

    // ============================================
    // SUMMARY AND WALLET
    // ============================================

    const summary = useFinanceQuery(
        teacherFinanceService.getSummary,
    );

    const wallet = useFinanceQuery(
        teacherFinanceService.getWallet,
    );

    // ============================================
    // EARNINGS FETCHER
    // ============================================

    const fetchEarnings = useCallback(
        (signal: AbortSignal) =>

            teacherFinanceService.getEarnings(
                earningsQuery,
                signal,
            ),

        [earningsQuery],
    );

    const earnings = useFinanceQuery(
        fetchEarnings,
        activeTab === "earnings",
    );

    // ============================================
    // WALLET TRANSACTIONS FETCHER
    // ============================================

    const fetchTransactions = useCallback(
        (signal: AbortSignal) =>

            teacherFinanceService
                .getWalletTransactions(
                    transactionsQuery,
                    signal,
                ),

        [transactionsQuery],
    );

    const transactions = useFinanceQuery(
        fetchTransactions,
        activeTab === "wallet",
    );

    // ============================================
    // PAYOUT FETCHER
    // ============================================

    const fetchPayouts = useCallback(
        (signal: AbortSignal) =>

            teacherFinanceService.getPayouts(
                payoutsQuery,
                signal,
            ),

        [payoutsQuery],
    );

    const payouts = useFinanceQuery(
        fetchPayouts,
        activeTab === "payouts",
    );

    // ============================================
    // EARNINGS FILTER HANDLERS
    // ============================================

    const setEarningsPage = (
        page: number,
    ) => {

        setEarningsQuery(previous => ({
            ...previous,
            page,
        }));
    };

    const setEarningsSource = (
        sourceType?: RevenueSourceType,
    ) => {

        setEarningsQuery(previous => ({
            ...previous,
            sourceType,
            page: 1,
        }));
    };

    const setEarningsStatus = (
        status?: EarningStatus,
    ) => {

        setEarningsQuery(previous => ({
            ...previous,
            status,
            page: 1,
        }));
    };

    // ============================================
    // WALLET FILTER HANDLERS
    // ============================================

    const setTransactionsPage = (
        page: number,
    ) => {

        setTransactionsQuery(previous => ({
            ...previous,
            page,
        }));
    };

    const setTransactionsType = (
        type?: WalletTransactionType,
    ) => {

        setTransactionsQuery(previous => ({
            ...previous,
            type,
            page: 1,
        }));
    };

    // ============================================
    // PAYOUT FILTER HANDLERS
    // ============================================

    const setPayoutsPage = (
        page: number,
    ) => {

        setPayoutsQuery(previous => ({
            ...previous,
            page,
        }));
    };

    const setPayoutsStatus = (
        status?: PayoutStatus,
    ) => {

        setPayoutsQuery(previous => ({
            ...previous,
            status,
            page: 1,
        }));
    };

    // ============================================
    // REFRESH DASHBOARD
    // ============================================

    const refreshAll = () => {

        summary.refresh();
        wallet.refresh();
        earnings.refresh();
        transactions.refresh();
        payouts.refresh();
    };

    return {

        activeTab,
        setActiveTab,

        summary,
        wallet,
        earnings,
        transactions,
        payouts,

        earningsQuery,
        transactionsQuery,
        payoutsQuery,

        setEarningsPage,
        setEarningsSource,
        setEarningsStatus,

        setTransactionsPage,
        setTransactionsType,

        setPayoutsPage,
        setPayoutsStatus,

        refreshAll,
    };
}