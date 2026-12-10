import {
    useCallback,
    useState,
} from "react";

import { useFinanceQuery } from "./useFinanceQuery";

import { adminFinanceService } from "../services/adminFinance.service";

import type {
    AdminEarningsQuery,
    AdminPayoutRequestsQuery,
    RevenueSourceType,
    EarningStatus,
    PayoutStatus,
} from "../types/finance";

export type AdminFinanceTab =
    | "revenue"
    | "earnings"
    | "payouts";

export function useAdminFinance() {

    // ============================================
    // ACTIVE TAB
    // ============================================

    const [activeTab, setActiveTab] =
        useState<AdminFinanceTab>(
            "revenue",
        );

    // ============================================
    // EARNINGS FILTERS
    // ============================================

    const [earningsQuery, setEarningsQuery] =
        useState<AdminEarningsQuery>({
            page: 1,
            limit: 10,
        });

    // ============================================
    // PAYOUT FILTERS
    // ============================================

    const [payoutsQuery, setPayoutsQuery] =
        useState<AdminPayoutRequestsQuery>({
            page: 1,
            limit: 10,
        });

    // ============================================
    // PLATFORM SUMMARY
    // ============================================

    const summary = useFinanceQuery(
        adminFinanceService.getSummary,
    );

    // ============================================
    // EARNINGS FETCHER
    // ============================================

    const fetchEarnings = useCallback(
        (signal: AbortSignal) =>

            adminFinanceService.getEarnings(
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
    // PAYOUT FETCHER
    // ============================================

    const fetchPayouts = useCallback(
        (signal: AbortSignal) =>

            adminFinanceService.getPayouts(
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

    const setEarningsTeacher = (
        teacherId?: string,
    ) => {

        setEarningsQuery(previous => ({
            ...previous,
            teacherId,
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

    const setPayoutsTeacher = (
        teacherId?: string,
    ) => {

        setPayoutsQuery(previous => ({
            ...previous,
            teacherId,
            page: 1,
        }));
    };

    // ============================================
    // REFRESH DASHBOARD
    // ============================================

    const refreshAll = () => {

        summary.refresh();
        earnings.refresh();
        payouts.refresh();
    };

    return {

        activeTab,
        setActiveTab,

        summary,
        earnings,
        payouts,

        earningsQuery,
        payoutsQuery,

        setEarningsPage,
        setEarningsSource,
        setEarningsStatus,
        setEarningsTeacher,

        setPayoutsPage,
        setPayoutsStatus,
        setPayoutsTeacher,

        refreshAll,
    };
}