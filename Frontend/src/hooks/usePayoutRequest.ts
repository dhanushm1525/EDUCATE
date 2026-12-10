import {
    useRef,
    useState,
} from "react";

import { teacherFinanceService } from "../services/teacherFinance.service";

import { getApiErrorMessage } from "../utils/apiError";

import { rupeesToPaise } from "../utils/finance";

import type {
    CreatePayoutRequestInput,
    PayoutOperationResult,
} from "../types/finance";

export function usePayoutRequest() {

    const [amount, setAmount] =
        useState("");

    const [isSubmitting, setIsSubmitting] =
        useState(false);

    const [errorMessage, setErrorMessage] =
        useState<string | null>(null);

    const [hasUnconfirmedRequest, setHasUnconfirmedRequest] =
        useState(false);

    const requestRef =
        useRef<CreatePayoutRequestInput | null>(
            null,
        );

    const submittingRef =
        useRef(false);

    // ============================================
    // UPDATE AMOUNT
    // ============================================

    const updateAmount = (
        value: string,
    ) => {

        if (
            submittingRef.current ||
            requestRef.current
        ) {

            return;
        }

        setAmount(value);

        setErrorMessage(null);
    };

    // ============================================
    // RESET FORM
    // ============================================

    const reset = () => {

        if (
            submittingRef.current ||
            requestRef.current
        ) {

            return;
        }

        setAmount("");

        setErrorMessage(null);

        setHasUnconfirmedRequest(false);
    };

    // ============================================
    // SUBMIT PAYOUT REQUEST
    // ============================================

    const submit = async (
        availableBalance: number,
    ): Promise<PayoutOperationResult | null> => {

        if (submittingRef.current) {

            return null;
        }

        let request = requestRef.current;

        if (!request) {

            const amountInPaise =
                rupeesToPaise(amount);

            if (amountInPaise === null) {

                setErrorMessage(
                    "Enter a valid withdrawal amount.",
                );

                return null;
            }

            if (
                !Number.isSafeInteger(availableBalance) ||
                availableBalance < 0
            ) {

                setErrorMessage(
                    "Wallet balance is unavailable.",
                );

                return null;
            }

            if (
                amountInPaise > availableBalance
            ) {

                setErrorMessage(
                    "Insufficient available balance.",
                );

                return null;
            }

            request = {

                amount: amountInPaise,

                requestId: crypto.randomUUID(),
            };

            requestRef.current = request;
        }

        submittingRef.current = true;

        setIsSubmitting(true);

        setErrorMessage(null);

        try {

            const result =
                await teacherFinanceService
                    .createPayout(request);

            requestRef.current = null;

            setHasUnconfirmedRequest(false);

            setAmount("");

            return result;

        } catch (error) {

            setErrorMessage(
                getApiErrorMessage(error),
            );

            setHasUnconfirmedRequest(true);

            return null;

        } finally {

            submittingRef.current = false;

            setIsSubmitting(false);
        }
    };

    return {

        amount,

        updateAmount,

        isSubmitting,

        errorMessage,

        hasUnconfirmedRequest,

        submit,

        reset,
    };
}