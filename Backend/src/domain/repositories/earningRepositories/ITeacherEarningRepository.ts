import { TeacherEarning } from "../../entities/TeacherEarning";
import { RevenueSourceType } from "../../../shared/enums/RevenueSourceType";
import { EarningStatus } from "../../../shared/enums/EarningStatus";

export interface TeacherEarningQuery {
    teacherId?: string;
    sourceType?: RevenueSourceType;
    status?: EarningStatus;

    page: number;
    limit: number;
}

export interface PaginatedTeacherEarnings {
    earnings: TeacherEarning[];
    total: number;
}

export interface EarningsSummary {
    grossRevenue: number;
    totalCommission: number;
    totalTeacherEarnings: number;

    pendingEarnings: number;
    availableEarnings: number;

    totalSales: number;
}

export interface ITeacherEarningRepository {

    findByPaymentId(
        paymentId: string,
    ): Promise<TeacherEarning | null>;

    findAll(
        query: TeacherEarningQuery,
    ): Promise<PaginatedTeacherEarnings>;

    getSummary(
        teacherId?: string,
    ): Promise<EarningsSummary>;
}