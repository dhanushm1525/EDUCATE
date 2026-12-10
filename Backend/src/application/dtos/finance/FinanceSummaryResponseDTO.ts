export interface FinanceSummaryResponseDTO {
    grossRevenue: number;
    totalCommission: number;
    totalTeacherEarnings: number;

    pendingEarnings: number;
    availableEarnings: number;

    totalSales: number;

    currency: "INR";
}