export interface FinancePaginationDTO {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
}

export interface FinancePaginationInput {
    page: number;
    limit: number;
}