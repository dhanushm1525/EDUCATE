import { useRef, useState } from "react";

import { adminFinanceService } from "../services/adminFinance.service";
import { getApiErrorMessage } from "../utils/apiError";

import type {
    PayoutOperationResult,
} from "../types/finance";

export type AdminPayoutAction =
    | "approve"
    | "reject"
    | "settle";

export function useAdminPayoutAction() {

    const [isSubmitting, setIsSubmitting] =
        useState(false);

    const [errorMessage, setErrorMessage] =
        useState<string | null>(null);

    const submittingRef = useRef(false);

    const execute = async (
        payoutId: string,
        action: AdminPayoutAction,
        details = "",
    ): Promise<PayoutOperationResult | null> => {

        if (submittingRef.current) {
            return null;
        }

        const normalizedDetails = details.trim();

        setErrorMessage(null);

        if (
            action === "reject" &&
            (
                !normalizedDetails ||
                normalizedDetails.length > 500
            )
        ) {
            setErrorMessage(
                "Enter a rejection reason of 1–500 characters.",
            );

            return null;
        }

        if (
            action === "settle" &&
            (
                !normalizedDetails ||
                normalizedDetails.length > 200
            )
        ) {
            setErrorMessage(
                "Enter a valid settlement reference.",
            );

            return null;
        }

        submittingRef.current = true;
        setIsSubmitting(true);

        try {

            switch (action) {

                case "approve":

                    return await adminFinanceService
                        .approvePayout(payoutId);

                case "reject":

                    return await adminFinanceService
                        .rejectPayout(payoutId, {
                            rejectionReason:
                                normalizedDetails,
                        });

                case "settle":

                    return await adminFinanceService
                        .settlePayout(payoutId, {
                            settlementReference:
                                normalizedDetails,
                        });
            }

        } catch (error) {

            setErrorMessage(
                getApiErrorMessage(error),
            );

            return null;

        } finally {

            submittingRef.current = false;

            setIsSubmitting(false);
        }
    };

    return {
        execute,
        isSubmitting,
        errorMessage,
    };
}